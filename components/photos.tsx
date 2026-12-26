"use client";

import { useEffect, useRef, useState } from "react";
import { addPhoto, deletePhoto, setCover } from "@/app/actions";
import type { Problem } from "@/lib/i18n";
import type { Photo } from "@/lib/types";
import { DeleteButton } from "./delete-button";
import { Icon } from "./icons";
import { fileToPhoto } from "./jpeg";
import { useText } from "./locale";
import { attempt } from "./save-form";

/** Opens the viewer on one of these photos. */
export type View = (photos: Photo[], id: number) => void;

export function usePhotoName() {
  const t = useText();
  return (photo: Photo) =>
    photo.kind === "day" ? t.short(photo.day) : `${t.photoKinds[photo.kind]}, ${t.short(photo.day)}`;
}

/** Photos of one kind, with tiles that add more from the camera or the gallery. */
export function PhotoGrid({
  projectId,
  kind,
  day,
  photos,
  onView,
}: {
  projectId: number;
  kind: "before" | "after" | "day";
  /** The day new photos belong to. */
  day: string;
  photos: Photo[];
  onView: View;
}) {
  const t = useText();
  const name = usePhotoName();
  const [progress, setProgress] = useState<{ at: number; of: number } | null>(null);
  const [error, setError] = useState<Problem | null>(null);

  // One request per photo, so a slow connection loses at most the one being sent.
  async function add(input: HTMLInputElement) {
    const files = [...(input.files ?? [])];
    input.value = ""; // so the same photo can be picked again
    let problem: Problem | null = null;
    for (const [index, file] of files.entries()) {
      setProgress({ at: index + 1, of: files.length });
      const picture = await fileToPhoto(file).catch(() => null);
      if (!picture) {
        problem = "badPhoto"; // the others may be fine
        continue;
      }
      const form = new FormData();
      form.set("projectId", String(projectId));
      form.set("kind", kind);
      form.set("day", day);
      form.set("photo", picture.photo);
      form.set("thumb", picture.thumb);
      const failed = await attempt(() => addPhoto(form));
      if (failed) {
        problem = failed;
        break;
      }
    }
    setError(problem);
    setProgress(null);
  }

  return (
    <>
      <ul className="photo-grid" data-kind={kind}>
        {photos.map((photo) => (
          <li key={photo.id}>
            <button className="thumb" onClick={() => onView(photos, photo.id)}>
              <img src={`/photos/${photo.id}?small`} alt={name(photo)} loading="lazy" />
            </button>
          </li>
        ))}
        {progress ? (
          <li className="photo-progress" role="status">
            <span className="spinner" aria-hidden="true" />
            {t.savingPhoto(progress.at, progress.of)}
          </li>
        ) : (
          <>
            <li>
              <label className="add-photo file-button">
                <Icon name="camera" /> {t.camera}
                <input type="file" accept="image/*" capture="environment" onChange={(event) => add(event.currentTarget)} />
              </label>
            </li>
            <li>
              <label className="add-photo file-button">
                <Icon name="image" /> {t.gallery}
                <input type="file" accept="image/*" multiple onChange={(event) => add(event.currentTarget)} />
              </label>
            </li>
          </>
        )}
      </ul>
      {error && <p className="error" role="alert">{t.errors[error]}</p>}
    </>
  );
}

/** How the project went: before, after, and every day's photos in one strip. */
export function ProjectPhotos({
  projectId,
  photos,
  today,
  onView,
}: {
  projectId: number;
  photos: Photo[];
  today: string;
  onView: View;
}) {
  const t = useText();
  const name = usePhotoName();
  const days = photos.filter((photo) => photo.kind === "day").reverse(); // the latest first

  return (
    <section className="photos">
      <h2>{t.photos}</h2>
      <div className="compare">
        {(["before", "after"] as const).map((kind) => (
          <div key={kind}>
            <h3>{t.photoKinds[kind]}</h3>
            <PhotoGrid
              projectId={projectId}
              kind={kind}
              day={today}
              photos={photos.filter((photo) => photo.kind === kind)}
              onView={onView}
            />
          </div>
        ))}
      </div>
      {days.length > 0 && (
        <>
          <h3>{t.dayByDay}</h3>
          <ul className="strip">
            {days.map((photo) => (
              <li key={photo.id}>
                <button onClick={() => onView(days, photo.id)}>
                  <span className="thumb"><img src={`/photos/${photo.id}?small`} alt="" loading="lazy" /></span>
                  {name(photo)}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

/** Photos full screen: swipe or use the arrows to go through them. */
export function PhotoViewer({ photos, start, onClose }: { photos: Photo[]; start: number; onClose: () => void }) {
  const t = useText();
  const name = usePhotoName();
  const dialog = useRef<HTMLDialogElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = useState(() => Math.max(0, photos.findIndex((photo) => photo.id === start)));
  const [error, setError] = useState<Problem | null>(null);
  const [saving, setSaving] = useState(false);
  const index = Math.min(scrolled, photos.length - 1); // the last one may have just been deleted
  const photo = photos[index];

  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    track.current!.scrollLeft = scrolled * track.current!.clientWidth;
    return () => element.close();
    // Only on opening: after that the track is the one that moves.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function go(step: number) {
    track.current!.scrollTo({ left: (index + step) * track.current!.clientWidth, behavior: "smooth" });
  }

  async function toggleCover() {
    setSaving(true);
    setError(await attempt(() => setCover(photo.id, !photo.cover)));
    setSaving(false);
  }

  return (
    <dialog
      ref={dialog}
      className="viewer"
      aria-label={t.photos}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft" && index > 0) go(-1);
        if (event.key === "ArrowRight" && index < photos.length - 1) go(1);
      }}
    >
      <header>
        <p aria-live="polite">
          <strong>{name(photo)}</strong>
          {photos.length > 1 && <span>{index + 1} / {photos.length}</span>}
        </p>
        <button type="button" className="round" aria-label={t.close} onClick={onClose}>
          <Icon name="close" />
        </button>
      </header>
      <div
        ref={track}
        className="track"
        onScroll={({ currentTarget: { scrollLeft, clientWidth } }) => setScrolled(Math.round(scrollLeft / clientWidth))}
      >
        {photos.map((one) => (
          <img key={one.id} src={`/photos/${one.id}`} alt={name(one)} loading="lazy" />
        ))}
      </div>
      {error && <p className="error" role="alert">{t.errors[error]}</p>}
      <footer>
        {photos.length > 1 && (
          <button type="button" className="round" aria-label={t.previousPhoto} disabled={index === 0} onClick={() => go(-1)}>
            <Icon name="back" />
          </button>
        )}
        <div className="grow">
          {photo.kind !== "cover" && (
            <button type="button" className="pill" aria-pressed={photo.cover} disabled={saving} onClick={toggleCover}>
              {photo.cover && <Icon name="check" />} {photo.cover ? t.isPreview : t.useAsPreview}
            </button>
          )}
          <DeleteButton
            key={photo.id}
            label={t.deletePhoto}
            question={t.confirmDeletePhoto}
            action={() => deletePhoto(photo.id)}
            onDeleted={() => photos.length === 1 && onClose()}
          />
        </div>
        {photos.length > 1 && (
          <button
            type="button"
            className="round"
            aria-label={t.nextPhoto}
            disabled={index === photos.length - 1}
            onClick={() => go(1)}
          >
            <Icon name="forward" />
          </button>
        )}
      </footer>
    </dialog>
  );
}

/** The project form's preview photo: the picture its card shows in the list. */
export function CoverField({ cover }: { cover?: number | null }) {
  const t = useText();
  const [picked, setPicked] = useState<{ photo: string; thumb: string } | null>(null);
  const [removed, setRemoved] = useState(false);
  const [bad, setBad] = useState(false);
  const src = picked?.thumb ?? (cover && !removed ? `/photos/${cover}?small` : null);

  async function pick(input: HTMLInputElement) {
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    const picture = await fileToPhoto(file).catch(() => null);
    setBad(!picture);
    if (picture) setPicked(picture);
  }

  return (
    <div className="cover-field">
      {picked && <input type="hidden" name="cover" value={picked.photo} />}
      {picked && <input type="hidden" name="coverThumb" value={picked.thumb} />}
      {removed && !picked && <input type="hidden" name="removeCover" value="1" />}
      <span className="thumb">{src ? <img src={src} alt="" /> : <Icon name="image" />}</span>
      <div className="grow">
        <span>{t.previewPhoto} <small>{t.optional}</small></span>
        <div className="cover-buttons">
          <label className="pill file-button">
            {src ? t.changePhoto : t.choosePhoto}
            <input type="file" accept="image/*" onChange={(event) => pick(event.currentTarget)} />
          </label>
          {src && (
            <button
              type="button"
              className="quiet"
              onClick={() => {
                setPicked(null);
                setRemoved(true);
              }}
            >
              {t.removePhoto}
            </button>
          )}
        </div>
        {bad && <p className="error" role="alert">{t.errors.badPhoto}</p>}
      </div>
    </div>
  );
}
