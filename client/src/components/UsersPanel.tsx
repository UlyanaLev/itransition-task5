import { useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Banner, User } from "../types/user";
import { apiRequest, errorMessage, isUnauthorized } from "../api/client";
import { Icon } from "./Icons";
import { translate, userCount } from "../i18n";
import type { Language, MessageKey } from "../i18n";

type SortKey = "name" | "email" | "status" | "lastLoginAt";
type SortDirection = "asc" | "desc";
type Action = "block" | "unblock" | "delete" | "deleteUnverified";

interface UsersPanelProps {
  users: User[];
  language: Language;
  onRefresh: () => Promise<void>;
  onBanner: (banner: Banner | null) => void;
  onBusyChange: (busy: boolean) => void;
}

function SelectAll({ checked, indeterminate, language, onChange }: {
  checked: boolean; indeterminate: boolean; language: Language; onChange: () => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  useLayoutEffect(() => {
    // note: Indeterminate is a DOM property, not an HTML attribute.
    if (ref.current) ref.current.indeterminate = indeterminate;
  }, [indeterminate]);
  return <input ref={ref} type="checkbox" className="form-check-input selection-checkbox"
    aria-label={translate(language, "selectAll")} checked={checked} onChange={onChange} />;
}

function formatLastLogin(value: string | null, language: Language): string {
  if (!value) return translate(language, "never");
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? translate(language, "invalidDate")
    : date.toLocaleString(language === "ru" ? "ru-RU" : "en-US");
}

function sortUsers(users: User[], key: SortKey, direction: SortDirection, language: Language): User[] {
  return [...users].sort((a, b) => {
    // nota bene: Never-logged-in users stay last in either direction.
    if (key === "lastLoginAt") {
      if (!a.lastLoginAt || !b.lastLoginAt) return a.lastLoginAt ? -1 : b.lastLoginAt ? 1 : a.id.localeCompare(b.id);
      const difference = new Date(a.lastLoginAt).getTime() - new Date(b.lastLoginAt).getTime();
      return (direction === "asc" ? difference : -difference) || a.id.localeCompare(b.id);
    }
    const difference = a[key].localeCompare(b[key], language, { sensitivity: "base" });
    return (direction === "asc" ? difference : -difference) || a.id.localeCompare(b.id);
  });
}

export function UsersPanel({ users, language, onRefresh, onBanner, onBusyChange }: UsersPanelProps) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("lastLoginAt");
  const [direction, setDirection] = useState<SortDirection>("desc");
  const [busy, setBusy] = useState(false);

  const visibleUsers = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return sortUsers(users.filter((user) =>
      [user.name, user.email, user.status, translate(language, user.status === "active" ? "active"
        : user.status === "blocked" ? "blocked"
          : user.status === "unverified" ? "unverified" : "otherStatus")]
        .some((value) => value.toLocaleLowerCase(language === "ru" ? "ru-RU" : "en-US").includes(query)),
    ), sortKey, direction, language);
  }, [users, search, sortKey, direction, language]);
  const selectedIds = users.filter((user) => selected.has(user.id)).map((user) => user.id);
  const selectedVisible = visibleUsers.filter((user) => selected.has(user.id)).length;
  const allVisible = visibleUsers.length > 0 && selectedVisible === visibleUsers.length;

  function toggleAll() {
    setSelected((previous) => {
      const next = new Set(previous);
      for (const user of visibleUsers) {
        if (allVisible) next.delete(user.id);
        else next.add(user.id);
      }
      return next;
    });
  }

  function toggleUser(id: string) {
    setSelected((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function changeSort(key: SortKey) {
    if (key === sortKey) setDirection((current) => current === "asc" ? "desc" : "asc");
    else {
      setSortKey(key);
      setDirection(key === "lastLoginAt" ? "desc" : "asc");
    }
  }

  async function act(action: Action) {
    const config: Record<Action, { path: string; method: string }> = {
      block: { path: "/api/users/block", method: "POST" },
      unblock: { path: "/api/users/unblock", method: "POST" },
      delete: { path: "/api/users", method: "DELETE" },
      deleteUnverified: { path: "/api/users/unverified", method: "DELETE" },
    };
    const current = config[action];
    setBusy(true);
    onBusyChange(true);
    onBanner(null);
    try {
      const result = await apiRequest<{ count: number }>(current.path, {
        method: current.method,
        ...(action === "deleteUnverified" ? {} : { body: JSON.stringify({ ids: selectedIds }) }),
      });
      setSelected(new Set());
      try {
        await onRefresh();
        const variables = {
          count: result.count,
          user: translate(language, action === "deleteUnverified"
            ? result.count === 1 ? "oneUnverified" : "manyUnverified"
            : result.count === 1 ? "oneUser" : "manyUsers"),
        };
        const successKey: MessageKey = action === "block" ? "actionBlocked"
          : action === "unblock" ? "actionUnblocked"
            : action === "deleteUnverified" ? "actionDeletedUnverified" : "actionDeleted";
        onBanner(result.count
          ? { kind: "success", text: translate(language, successKey, variables) }
          : { kind: "info", text: translate(language, "nothingChanged") });
      } catch (error) {
        if (!isUnauthorized(error)) {
          onBanner({ kind: "danger", text: translate(language, "refreshFailed") });
        }
      }
    } catch (error) {
      if (!isUnauthorized(error)) onBanner({ kind: "danger", text: errorMessage(error) });
    } finally {
      setBusy(false);
      onBusyChange(false);
    }
  }

  function header(key: SortKey, labelKey: MessageKey) {
    const current = key === sortKey;
    return (
      <th scope="col" aria-sort={current ? (direction === "asc" ? "ascending" : "descending") : "none"}>
        <button type="button" className={`sort-button ${current ? "sort-active" : ""}`} onClick={() => changeSort(key)}>
          {translate(language, labelKey)}<Icon name="sort" />
          {current && <span className="visually-hidden">, {translate(language, direction === "asc" ? "sortedAscending" : "sortedDescending")}</span>}
        </button>
      </th>
    );
  }

  return (
    <section className="directory" aria-labelledby="users-heading">
      <div className="directory-heading">
        <div>
          <div className="eyebrow">{translate(language, "workspaceMembers")}</div>
          <h1 id="users-heading">{translate(language, "users")}</h1>
          <p className="muted-copy">{translate(language, "directorySubtitle")}</p>
        </div>
        <span className="member-count">{userCount(users.length, language)}</span>
      </div>

      <div className="table-card">
        <div className="table-controls">
          <div className="toolbar" role="toolbar" aria-label={translate(language, "actions")}>
            <span title={translate(language, "blockSelected")}>
              <button type="button" className="btn btn-primary toolbar-block" disabled={busy || selectedIds.length === 0}
                onClick={() => void act("block")}><Icon name="block" /> {translate(language, "block")}</button>
            </span>
            <span title={translate(language, "unblockSelected")}>
              <button type="button" className="btn toolbar-icon" aria-label={translate(language, "unblockSelected")}
                disabled={busy || selectedIds.length === 0} onClick={() => void act("unblock")}><Icon name="unblock" /></button>
            </span>
            <span title={translate(language, "deleteSelected")}>
              <button type="button" className="btn toolbar-icon" aria-label={translate(language, "deleteSelected")}
                disabled={busy || selectedIds.length === 0} onClick={() => void act("delete")}><Icon name="delete" /></button>
            </span>
            <span title={translate(language, "deleteUnverified")}>
              <button type="button" className="btn toolbar-icon" aria-label={translate(language, "deleteUnverified")}
                disabled={busy || !users.some((user) => user.status === "unverified")}
                onClick={() => void act("deleteUnverified")}><Icon name="deleteUnverified" /></button>
            </span>
          </div>
          <div className="table-tools">
            <span className="selection-count" aria-live="polite">{translate(language, "selectedCount", { count: selectedIds.length })}</span>
            <div className="search-field">
              <Icon name="search" />
              <input className="form-control" type="search" aria-label={translate(language, "searchUsers")}
                placeholder={translate(language, "searchUsers")}
                value={search} onChange={(event) => setSearch(event.target.value)} />
            </div>
          </div>
        </div>

        <div className="table-responsive">
          <table className="table align-middle users-table">
            <thead>
              <tr>
                <th scope="col" className="checkbox-column">
                  <SelectAll checked={allVisible} indeterminate={selectedVisible > 0 && !allVisible}
                    language={language} onChange={toggleAll} />
                </th>
                {header("name", "columnName")}
                {header("email", "columnEmail")}
                {header("status", "columnStatus")}
                {header("lastLoginAt", "lastLogin")}
              </tr>
            </thead>
            <tbody>
              {visibleUsers.map((user) => (
                <tr key={user.id} className={selected.has(user.id) ? "selected-row" : undefined}>
                  <td className="checkbox-column">
                    <input type="checkbox" className="form-check-input selection-checkbox"
                      aria-label={translate(language, "selectUser", { name: user.name, email: user.email })}
                      checked={selected.has(user.id)}
                      onChange={() => toggleUser(user.id)} />
                  </td>
                  <td className="user-name">{user.name}</td>
                  <td className="user-email">{user.email}</td>
                  <td><span className={`status-badge status-${["active", "blocked", "unverified"].includes(user.status) ? user.status : "other"}`}>
                    {translate(language, user.status === "active" ? "active"
                      : user.status === "blocked" ? "blocked"
                        : user.status === "unverified" ? "unverified" : "otherStatus")}
                  </span></td>
                  <td className="last-login" title={user.lastLoginAt ?? translate(language, "neverLoggedIn")}>
                    {formatLastLogin(user.lastLoginAt, language)}
                  </td>
                </tr>
              ))}
              {visibleUsers.length === 0 && <tr><td colSpan={5} className="empty-table">
                {translate(language, users.length ? "noSearchResults" : "noUsers")}
              </td></tr>}
            </tbody>
          </table>
        </div>
        <div className="table-footer">{translate(language, "showingUsers", { visible: visibleUsers.length, total: users.length })}</div>
      </div>
    </section>
  );
}
