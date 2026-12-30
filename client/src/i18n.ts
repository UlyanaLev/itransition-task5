export type Language = "en" | "ru";

const messages = {
  language: { en: "Language", ru: "Язык" },
  brandAccessible: { en: "Members workspace", ru: "Пространство участников" },
  welcomeHeading: { en: "A better way to manage your team.", ru: "Управляйте командой по-новому." },
  welcomeSubtitle: { en: "One calm, clear space for the people who make your work matter.", ru: "Пространство для людей, которые помогают вашему делу расти." },
  authEyebrow: { en: "YOUR WORKSPACE, IN ONE PLACE", ru: "ВАШЕ РАБОЧЕЕ ПРОСТРАНСТВО" },
  accessEyebrow: { en: "ACCOUNT ACCESS", ru: "ВХОД В АККАУНТ" },
  createHeading: { en: "Create your account", ru: "Создайте аккаунт" },
  createAccount: { en: "Create account", ru: "Создать аккаунт" },
  welcomeBack: { en: "Welcome back", ru: "С возвращением" },
  joinWorkspace: { en: "Join the workspace to manage your team.", ru: "Присоединитесь к пространству и управляйте командой." },
  signInWorkspace: { en: "Sign in to manage your workspace.", ru: "Войдите, чтобы управлять пространством." },
  name: { en: "Name", ru: "Имя" },
  email: { en: "Email address", ru: "Электронная почта" },
  namePlaceholder: { en: "Your name", ru: "Ваше имя" },
  emailPlaceholder: { en: "you@example.com", ru: "почта@example.ru" },
  passwordPlaceholder: { en: "Enter your password", ru: "Введите пароль" },
  password: { en: "Password", ru: "Пароль" },
  pleaseWait: { en: "Please wait...", ru: "Подождите..." },
  signIn: { en: "Sign in", ru: "Войти" },
  alreadyAccount: { en: "Already have an account?", ru: "Уже есть аккаунт?" },
  newToWorkspace: { en: "New to the workspace?", ru: "Впервые здесь?" },
  google: { en: "Continue with Google", ru: "Продолжить с Google" },
  googleNotConfigured: { en: "Google sign-in is not configured yet. Use your email and password instead.", ru: "Вход через Google пока не настроен. Используйте электронную почту и пароль." },
  continueWith: { en: "or continue with", ru: "или продолжить через" },
  checkingSession: { en: "Checking your session...", ru: "Проверяем сессию..." },
  signedOut: { en: "You have signed out.", ru: "Вы вышли из аккаунта." },
  sessionEnded: { en: "Your session is unavailable or has ended. Please sign in to continue.", ru: "Сессия завершена или недоступна. Войдите, чтобы продолжить." },
  signedIn: { en: "Signed in successfully.", ru: "Вы успешно вошли." },
  registrationSuccess: { en: "Registration successful. Please check your email for verification.", ru: "Регистрация завершена. Проверьте почту, чтобы подтвердить адрес." },
  verificationMissing: { en: "Verification failed: the link is missing a token.", ru: "Не удалось подтвердить адрес: в ссылке нет токена." },
  verificationSuccess: { en: "Verification processed. Eligible unverified accounts are now active.", ru: "Проверка завершена. Подходящие неподтверждённые аккаунты теперь активны." },
  verificationFailed: { en: "Verification failed: {{message}}", ru: "Не удалось подтвердить адрес: {{message}}" },
  workspaceMembers: { en: "WORKSPACE / MEMBERS", ru: "ПРОСТРАНСТВО / УЧАСТНИКИ" },
  users: { en: "Users", ru: "Пользователи" },
  userCountOne: { en: "{{count}} user", ru: "{{count}} пользователь" },
  userCountFew: { en: "{{count}} users", ru: "{{count}} пользователя" },
  userCountMany: { en: "{{count}} users", ru: "{{count}} пользователей" },
  userCountOther: { en: "{{count}} users", ru: "{{count}} пользователя" },
  directorySubtitle: { en: "View and manage access for everyone in your workspace.", ru: "Просматривайте участников пространства и управляйте их доступом." },
  signOut: { en: "Sign out", ru: "Выйти" },
  actions: { en: "User actions", ru: "Действия с пользователями" },
  blockSelected: { en: "Block selected users", ru: "Заблокировать выбранных пользователей" },
  block: { en: "Block", ru: "Блокировать" },
  unblockSelected: { en: "Unblock selected users", ru: "Разблокировать выбранных пользователей" },
  deleteSelected: { en: "Delete selected users", ru: "Удалить выбранных пользователей" },
  deleteUnverified: { en: "Delete all unverified users", ru: "Удалить неподтверждённых пользователей" },
  selectedCount: { en: "{{count}} selected", ru: "Выбрано: {{count}}" },
  searchUsers: { en: "Search users", ru: "Поиск пользователей" },
  selectAll: { en: "Select all visible users", ru: "Выбрать всех видимых пользователей" },
  selectUser: { en: "Select {{name}} ({{email}})", ru: "Выбрать {{name}} ({{email}})" },
  columnName: { en: "Name", ru: "Имя" },
  columnEmail: { en: "Email", ru: "Почта" },
  columnStatus: { en: "Status", ru: "Статус" },
  lastLogin: { en: "Last login", ru: "Последний вход" },
  sortedAscending: { en: "sorted ascending", ru: "сортировка по возрастанию" },
  sortedDescending: { en: "sorted descending", ru: "сортировка по убыванию" },
  active: { en: "Active", ru: "Активен" },
  blocked: { en: "Blocked", ru: "Заблокирован" },
  unverified: { en: "Unverified", ru: "Не подтверждён" },
  otherStatus: { en: "Other", ru: "Другое" },
  never: { en: "Never", ru: "Никогда" },
  neverLoggedIn: { en: "Never logged in", ru: "Ещё не входил" },
  invalidDate: { en: "Invalid date", ru: "Некорректная дата" },
  noSearchResults: { en: "No users match your search.", ru: "Пользователи не найдены." },
  noUsers: { en: "No users to display.", ru: "Нет пользователей для отображения." },
  showingUsers: { en: "Showing {{visible}} of {{total}} users", ru: "Показано {{visible}} из {{total}} пользователей" },
  actionBlocked: { en: "{{count}} {{user}} blocked.", ru: "Пользователей заблокировано: {{count}}." },
  actionUnblocked: { en: "{{count}} {{user}} unblocked.", ru: "Пользователей разблокировано: {{count}}." },
  actionDeleted: { en: "{{count}} {{user}} deleted.", ru: "Пользователей удалено: {{count}}." },
  actionDeletedUnverified: { en: "{{count}} {{user}} deleted.", ru: "Неподтверждённых пользователей удалено: {{count}}." },
  oneUser: { en: "user", ru: "пользователь" },
  manyUsers: { en: "users", ru: "пользователей" },
  oneUnverified: { en: "unverified user", ru: "неподтверждённый пользователь" },
  manyUnverified: { en: "unverified users", ru: "неподтверждённых пользователей" },
  nothingChanged: { en: "No users were changed.", ru: "Изменений нет." },
  refreshFailed: { en: "Action completed, but the list could not be refreshed.", ru: "Действие выполнено, но список не удалось обновить." },
  footer: { en: "A simpler way to manage your workspace.", ru: "Простое управление рабочим пространством." },
  invalidCredentials: { en: "Invalid credentials or account blocked", ru: "Неверные данные для входа или аккаунт заблокирован." },
  conflict: { en: "A record with this value already exists", ru: "Запись с таким значением уже существует." },
  authenticationRequired: { en: "Authentication required", ru: "Требуется войти в аккаунт." },
  invalidJson: { en: "Invalid JSON", ru: "Некорректные данные запроса." },
  internalError: { en: "Internal server error", ru: "Внутренняя ошибка сервера." },
  invalidVerification: { en: "Invalid or expired verification link", ru: "Ссылка подтверждения недействительна или устарела." },
  badRequest: { en: "A JSON object is required", ru: "Тело запроса должно быть JSON-объектом." },
  requestFailed: { en: "Request failed ({{status}}).", ru: "Ошибка запроса ({{status}})." },
  invalidResponse: { en: "The server returned an invalid response.", ru: "Сервер вернул некорректный ответ." },
  networkError: { en: "Unable to complete the request. Please try again.", ru: "Не удалось выполнить запрос. Попробуйте ещё раз." },
  nameValidation: { en: "name must be a non-empty string", ru: "Укажите имя." },
  emailValidation: { en: "email must be a single valid email address", ru: "Укажите корректный адрес электронной почты." },
  passwordValidation: { en: "password must be a non-empty string", ru: "Пароль не должен быть пустым." },
  idsValidation: { en: "ids must be a non-empty array of user IDs", ru: "Выберите хотя бы одного пользователя." },
  invalidField: { en: "Invalid {{field}}", ru: "Некорректное поле: {{field}}" },
} as const;

export type MessageKey = keyof typeof messages;

export function translate(language: Language, key: MessageKey, variables: Record<string, string | number> = {}): string {
  return messages[key][language].replace(/\{\{(\w+)\}\}/g, (_match, name: string) => String(variables[name] ?? ""));
}

export function initialLanguage(): Language {
  try {
    return localStorage.getItem("task5-language") === "ru" ? "ru" : "en";
  } catch {
    return "en";
  }
}

export function userCount(count: number, language: Language): string {
  const category = new Intl.PluralRules(language).select(count);
  const key: MessageKey = category === "one" ? "userCountOne"
    : category === "few" ? "userCountFew" : category === "many" ? "userCountMany" : "userCountOther";
  return translate(language, key, { count });
}

export function localizedError(message: string, language: Language): string {
  const exact: Partial<Record<string, MessageKey>> = {
    "Invalid credentials or account blocked": "invalidCredentials",
    "A record with this value already exists": "conflict",
    "Authentication required": "authenticationRequired",
    "Invalid JSON": "invalidJson",
    "Internal server error": "internalError",
    "Invalid or expired verification link": "invalidVerification",
    "A JSON object is required": "badRequest",
    "The server returned an invalid response.": "invalidResponse",
    "Unable to complete the request. Please try again.": "networkError",
    "name must be a non-empty string": "nameValidation",
    "email must be a single valid email address": "emailValidation",
    "password must be a non-empty string": "passwordValidation",
    "ids must be a non-empty array of user IDs": "idsValidation",
  };
  const key = exact[message];
  if (key) return translate(language, key);
  const requiredField = /^(name|email|password) must be a non-empty string$/.exec(message);
  if (requiredField) {
    const field = language === "ru"
      ? translate(language, requiredField[1] as "name" | "email" | "password")
      : requiredField[1];
    return translate(language, "invalidField", { field });
  }
  const status = /^Request failed \((\d+)\)\.$/.exec(message);
  if (status) return translate(language, "requestFailed", { status: status[1] });
  return message;
}
