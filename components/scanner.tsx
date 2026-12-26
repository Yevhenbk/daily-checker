"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "./icons";
import { fileToJpeg, toJpeg } from "./jpeg";
import { useText } from "./locale";

/**
 * The phone's camera, live, with a button to take the picture. Where the camera
 * can't open (no permission, no camera, or a page not on https) it offers a photo
 * from the camera app or the gallery instead.
 */
export function Scanner({ onPhoto }: { onPhoto: (jpeg: string) => void }) {
  const t = useText();
  const video = useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [failed, setFailed] = useState(false);
  const [shot, setShot] = useState<string | null>(null);
  const [badFile, setBadFile] = useState(false);

  useEffect(() => {
    let live: MediaStream | undefined;
    let gone = false;
    if (!navigator.mediaDevices?.getUserMedia) {
      setFailed(true);
      return;
    }
    navigator.mediaDevices
      .getUserMedia({
        video: { facingMode: { ideal: "environment" }, width: { ideal: 2560 }, height: { ideal: 1440 } },
        audio: false,
      })
      .then((opened) => {
        if (gone) return opened.getTracks().forEach((track) => track.stop());
        live = opened;
        setStream(opened);
      })
      .catch(() => !gone && setFailed(true));
    // Closing the scanner turns the camera off.
    return () => {
      gone = true;
      live?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  useEffect(() => {
    if (video.current && stream) video.current.srcObject = stream;
  }, [stream]);

  function capture() {
    const frame = video.current;
    if (!frame?.videoWidth) return;
    setShot(toJpeg(frame, frame.videoWidth, frame.videoHeight));
  }

  async function pick(file: File | undefined) {
    if (!file) return;
    try {
      setBadFile(false);
      setShot(await fileToJpeg(file));
    } catch {
      setBadFile(true);
    }
  }

  return (
    <div className="scanner">
      <div className="viewfinder" data-live={Boolean(stream) && !shot}>
        {stream && <video ref={video} autoPlay playsInline muted hidden={Boolean(shot)} />}
        {shot && <img src={shot} alt={t.invoicePhoto} />}
        {!stream && !shot && (
          <p className="viewfinder-empty">
            <Icon name="receipt" />
            {failed ? t.cameraUnavailable : null}
          </p>
        )}
        {stream && !shot && <span className="frame" aria-hidden="true" />}
      </div>
      {badFile && <p className="error" role="alert">{t.errors.badPhoto}</p>}

      {shot ? (
        <div className="scanner-actions">
          <button type="button" className="button" onClick={() => onPhoto(shot)}>{t.usePhoto}</button>
          <button type="button" className="cancel" onClick={() => setShot(null)}>{t.retake}</button>
        </div>
      ) : (
        <div className="scanner-actions">
          {stream ? (
            <>
              <p className="hint centered">{t.fitInvoice}</p>
              <button type="button" className="shutter" aria-label={t.takePhoto} onClick={capture} />
            </>
          ) : (
            <label className="button file-button">
              <Icon name="camera" /> {t.takePhoto}
              <input type="file" accept="image/*" capture="environment" onChange={(e) => pick(e.target.files?.[0])} />
            </label>
          )}
          <label className="cancel file-button">
            {t.choosePhoto}
            <input type="file" accept="image/*" onChange={(e) => pick(e.target.files?.[0])} />
          </label>
        </div>
      )}
    </div>
  );
}
