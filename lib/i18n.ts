// Every word the app shows, and how each language writes dates, money and plurals.

export const LOCALES = {
  es: { name: "Español", short: "ES" },
  uk: { name: "Українська", short: "УК" },
  en: { name: "English", short: "EN" },
};
export type Locale = keyof typeof LOCALES;
export const LOCALE_COOKIE = "crew_lang";

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && Object.hasOwn(LOCALES, value);
}

type Forms = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };

const es = {
  tag: "es-ES",
  language: "Idioma",
  password: "Contraseña",
  logIn: "Entrar",
  loggingIn: "Entrando…",
  logOut: "Salir",
  projects: "Proyectos",
  noProjects: "Aún no hay proyectos. Añade el primero y luego a las personas que trabajan en él.",
  addProject: "Añadir proyecto",
  newProject: "Nuevo proyecto",
  editProject: "Editar proyecto",
  deleteProject: "Eliminar proyecto",
  confirmDeleteProject: (name: string) =>
    `¿Eliminar ${name}, sus trabajadores y todos sus días? No se puede deshacer.`,
  projectName: "Nombre",
  workerName: "Nombre",
  address: "Dirección",
  optional: "opcional",
  edit: "Editar",
  save: "Guardar",
  saving: "Guardando…",
  deleting: "Eliminando…",
  close: "Cerrar",
  workerForms: { one: "trabajador", other: "trabajadores" } as Forms,
  dayForms: { one: "día", other: "días" } as Forms,
  noWorkers: "Sin trabajadores todavía",
  nobodyHere: "Aún no hay nadie. Añade a un trabajador y toca su nombre cada día que trabaje.",
  addWorker: "Añadir trabajador",
  newWorker: "Nuevo trabajador",
  removeWorker: "Quitar trabajador",
  confirmRemoveWorker: (name: string) =>
    `¿Quitar a ${name} y todos sus días de este proyecto? No se puede deshacer.`,
  dailySalary: "Salario diario en €",
  view: "Vista",
  dayView: "Día",
  monthView: "Calendario",
  today: "Hoy",
  backToToday: "Volver a hoy",
  chooseDay: "Elegir un día",
  previousDay: "Día anterior",
  nextDay: "Día siguiente",
  previousMonth: "Mes anterior",
  nextMonth: "Mes siguiente",
  weekdays: ["L", "M", "X", "J", "V", "S", "D"],
  worked: (present: number, all: number) => `Trabajaron: ${present} de ${all}`,
  tapWhoWorked: "Toca a quien haya trabajado",
  days: "Días",
  daysOf: (name: string) => `Días y datos de ${name}`,
  tapDays: "Toca los días trabajados. Se guardan al momento.",
  allTime: "En total",
  details: "Datos",
  saveDetails: "Guardar datos",
  totals: "Totales",
  total: "Total",
  notFound: "Este proyecto no está aquí",
  notFoundHint: "Puede que se haya eliminado.",
  backToProjects: "Volver a proyectos",
  loadFailed: "No se ha podido cargar",
  loadFailedHint: "Comprueba la conexión e inténtalo de nuevo.",
  tryAgain: "Reintentar",
  errors: {
    notConfigured: "Falta configurar APP_PASSWORD en el servidor.",
    tooManyTries: "Demasiados intentos. Espera 15 minutos y vuelve a probar.",
    wrongPassword: "La contraseña no es correcta.",
    projectName: "Ponle un nombre al proyecto.",
    workerName: "Ponle un nombre al trabajador.",
    rate: "Escribe el salario diario como número, por ejemplo 80 o 82,50.",
    offline: "No se ha guardado. Comprueba la conexión e inténtalo de nuevo.",
  },
};

type Words = typeof es;
export type Problem = keyof Words["errors"];

const uk: Words = {
  tag: "uk-UA",
  language: "Мова",
  password: "Пароль",
  logIn: "Увійти",
  loggingIn: "Входимо…",
  logOut: "Вийти",
  projects: "Проєкти",
  noProjects: "Проєктів ще немає. Додайте перший, а потім людей, які на ньому працюють.",
  addProject: "Додати проєкт",
  newProject: "Новий проєкт",
  editProject: "Редагувати проєкт",
  deleteProject: "Видалити проєкт",
  confirmDeleteProject: (name) =>
    `Видалити «${name}», його працівників і всі їхні дні? Це не можна скасувати.`,
  projectName: "Назва",
  workerName: "Ім’я",
  address: "Адреса",
  optional: "необов’язково",
  edit: "Редагувати",
  save: "Зберегти",
  saving: "Зберігаємо…",
  deleting: "Видаляємо…",
  close: "Закрити",
  workerForms: { one: "працівник", few: "працівники", many: "працівників", other: "працівника" },
  dayForms: { one: "день", few: "дні", many: "днів", other: "дня" },
  noWorkers: "Працівників ще немає",
  nobodyHere: "Тут ще нікого немає. Додайте працівника й торкайтеся його імені щодня, коли він працює.",
  addWorker: "Додати працівника",
  newWorker: "Новий працівник",
  removeWorker: "Прибрати працівника",
  confirmRemoveWorker: (name) =>
    `Прибрати з проєкту працівника ${name} і всі його дні? Це не можна скасувати.`,
  dailySalary: "Оплата за день, €",
  view: "Вигляд",
  dayView: "День",
  monthView: "Календар",
  today: "Сьогодні",
  backToToday: "До сьогодні",
  chooseDay: "Вибрати день",
  previousDay: "Попередній день",
  nextDay: "Наступний день",
  previousMonth: "Попередній місяць",
  nextMonth: "Наступний місяць",
  weekdays: ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Нд"],
  worked: (present, all) => `Працювали: ${present} з ${all}`,
  tapWhoWorked: "Торкніться тих, хто працював",
  days: "Дні",
  daysOf: (name) => `Дні та дані: ${name}`,
  tapDays: "Торкніться робочих днів. Вони зберігаються одразу.",
  allTime: "За весь час",
  details: "Дані",
  saveDetails: "Зберегти дані",
  totals: "Підсумки",
  total: "Разом",
  notFound: "Такого проєкту немає",
  notFoundHint: "Можливо, його видалили.",
  backToProjects: "До проєктів",
  loadFailed: "Не вдалося завантажити",
  loadFailedHint: "Перевірте з’єднання і спробуйте ще раз.",
  tryAgain: "Спробувати ще раз",
  errors: {
    notConfigured: "На сервері ще не задано APP_PASSWORD.",
    tooManyTries: "Забагато спроб. Зачекайте 15 хвилин і спробуйте знову.",
    wrongPassword: "Неправильний пароль.",
    projectName: "Дайте проєкту назву.",
    workerName: "Вкажіть ім’я працівника.",
    rate: "Вкажіть оплату за день числом, наприклад 80 або 82,50.",
    offline: "Не збережено. Перевірте з’єднання і спробуйте ще раз.",
  },
};

const en: Words = {
  tag: "en-IE",
  language: "Language",
  password: "Password",
  logIn: "Log in",
  loggingIn: "Logging in…",
  logOut: "Log out",
  projects: "Projects",
  noProjects: "No projects yet. Add the first one, then add the people working on it.",
  addProject: "Add project",
  newProject: "New project",
  editProject: "Edit project",
  deleteProject: "Delete project",
  confirmDeleteProject: (name) =>
    `Delete ${name}, its workers and all their days? This can’t be undone.`,
  projectName: "Name",
  workerName: "Name",
  address: "Street address",
  optional: "optional",
  edit: "Edit",
  save: "Save",
  saving: "Saving…",
  deleting: "Deleting…",
  close: "Close",
  workerForms: { one: "worker", other: "workers" },
  dayForms: { one: "day", other: "days" },
  noWorkers: "No workers yet",
  nobodyHere: "Nobody here yet. Add a worker, then tap their name on each day they work.",
  addWorker: "Add worker",
  newWorker: "New worker",
  removeWorker: "Remove worker",
  confirmRemoveWorker: (name) =>
    `Remove ${name} and all their days from this project? This can’t be undone.`,
  dailySalary: "Daily salary in €",
  view: "View",
  dayView: "Day",
  monthView: "Calendar",
  today: "Today",
  backToToday: "Back to today",
  chooseDay: "Choose a day",
  previousDay: "Previous day",
  nextDay: "Next day",
  previousMonth: "Previous month",
  nextMonth: "Next month",
  weekdays: ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"],
  worked: (present, all) => `${present} of ${all} worked`,
  tapWhoWorked: "Tap whoever worked",
  days: "Days",
  daysOf: (name) => `Days and details for ${name}`,
  tapDays: "Tap the days they worked. Each tap saves.",
  allTime: "All time",
  details: "Details",
  saveDetails: "Save details",
  totals: "Totals",
  total: "Total",
  notFound: "This project isn’t here",
  notFoundHint: "It may have been deleted.",
  backToProjects: "Back to projects",
  loadFailed: "Couldn’t load this",
  loadFailedHint: "Check your connection, then try again.",
  tryAgain: "Try again",
  errors: {
    notConfigured: "APP_PASSWORD is not set on the server yet.",
    tooManyTries: "Too many tries. Wait 15 minutes and try again.",
    wrongPassword: "That password isn’t right.",
    projectName: "Give the project a name.",
    workerName: "Give the worker a name.",
    rate: "Write the daily salary as a number, like 80 or 82.50.",
    offline: "That didn’t save. Check your connection and try again.",
  },
};

function build(words: Words) {
  const plurals = new Intl.PluralRules(words.tag);
  const count = (n: number, forms: Forms) => `${n} ${forms[plurals.select(n)] ?? forms.other}`;

  const euros = (amount: number) =>
    new Intl.NumberFormat(words.tag, {
      style: "currency",
      currency: "EUR",
      currencyDisplay: "narrowSymbol",
      minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    }).format(amount);

  const dayCount = (n: number) => count(n, words.dayForms);

  return {
    ...words,
    euros,
    dayCount,
    workerCount: (n: number) => count(n, words.workerForms),
    /** "12 days · €960", or just the days when no salary is set. */
    tally: (days: number, rate: number | null) =>
      rate === null ? dayCount(days) : `${dayCount(days)} · ${euros(days * rate)}`,
    /** Writes out a "YYYY-MM-DD" day, capitalised to stand on its own. */
    date: (day: string, options: Intl.DateTimeFormatOptions) => {
      const text = new Intl.DateTimeFormat(words.tag, { ...options, timeZone: "UTC" }).format(
        new Date(`${day}T00:00:00Z`),
      );
      return text.charAt(0).toLocaleUpperCase(words.tag) + text.slice(1);
    },
  };
}

export const texts = { es: build(es), uk: build(uk), en: build(en) };
