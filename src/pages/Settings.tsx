import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  RotateCcw,
  Save,
  ShieldCheck,
} from "lucide-react";
import { useApp } from "../app/AppContext";
import type { CenterSettings } from "../domain/types";
import { shortDate, time } from "../domain/logic";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  Field,
  PageHeader,
  SearchField,
} from "../components/ui";

function saveFile(name: string, value: string) {
  const blob = new Blob([value], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function SettingsPage() {
  const { data, dispatch, notify, reset, exportData, importData } = useApp();
  const [settings, setSettings] = useState<CenterSettings>(data.settings);
  const [confirmReset, setConfirmReset] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (
      !settings.centerName.trim() ||
      !settings.email.includes("@") ||
      settings.cancellationHours < 0
    )
      return;
    dispatch({
      type: "settings",
      value: settings,
      audit: {
        actor: "Demo administrator",
        action: "settings.saved",
        entityType: "settings",
        entityId: "workspace",
        summary: "Updated workspace settings",
      },
    });
    notify("Workspace settings saved.");
  };
  const exportBackup = async () => {
    saveFile(
      `classfolio-backup-${new Date().toISOString().slice(0, 10)}.json`,
      await exportData(),
    );
    notify("Backup downloaded.");
  };
  const importBackup = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      await importData(await file.text());
    } finally {
      event.target.value = "";
    }
  };
  const doReset = async () => {
    await reset();
    setSettings(data.settings);
    setConfirmReset(false);
  };
  return (
    <div className="page">
      <PageHeader
        eyebrow="Administration"
        title="Settings & data"
        description="Configure the fictional workspace and manage browser-local records."
      />
      <div className="settings-layout">
        <form onSubmit={submit} className="settings-main">
          <Card>
            <CardHeader
              title="Learning center"
              description="Shown across the workspace and reports"
            />
            <div className="form-grid">
              <Field label="Center name">
                <input
                  required
                  value={settings.centerName}
                  onChange={(event) =>
                    setSettings({ ...settings, centerName: event.target.value })
                  }
                />
              </Field>
              <Field label="Contact email">
                <input
                  required
                  type="email"
                  value={settings.email}
                  onChange={(event) =>
                    setSettings({ ...settings, email: event.target.value })
                  }
                />
              </Field>
              <Field label="Phone">
                <input
                  value={settings.phone}
                  onChange={(event) =>
                    setSettings({ ...settings, phone: event.target.value })
                  }
                />
              </Field>
              <Field label="Timezone">
                <select
                  value={settings.timezone}
                  onChange={(event) =>
                    setSettings({ ...settings, timezone: event.target.value })
                  }
                >
                  {[
                    "America/Los_Angeles",
                    "America/New_York",
                    "Europe/London",
                    "Asia/Singapore",
                    "Australia/Sydney",
                  ].map((zone) => (
                    <option key={zone}>{zone}</option>
                  ))}
                </select>
              </Field>
              <Field label="Address line">
                <input
                  value={settings.address.line1}
                  onChange={(event) =>
                    setSettings({
                      ...settings,
                      address: {
                        ...settings.address,
                        line1: event.target.value,
                      },
                    })
                  }
                />
              </Field>
              <Field label="City">
                <input
                  value={settings.address.city}
                  onChange={(event) =>
                    setSettings({
                      ...settings,
                      address: {
                        ...settings.address,
                        city: event.target.value,
                      },
                    })
                  }
                />
              </Field>
              <Field label="Region">
                <input
                  value={settings.address.region}
                  onChange={(event) =>
                    setSettings({
                      ...settings,
                      address: {
                        ...settings.address,
                        region: event.target.value,
                      },
                    })
                  }
                />
              </Field>
              <Field label="Postal code">
                <input
                  value={settings.address.postalCode}
                  onChange={(event) =>
                    setSettings({
                      ...settings,
                      address: {
                        ...settings.address,
                        postalCode: event.target.value,
                      },
                    })
                  }
                />
              </Field>
            </div>
          </Card>
          <Card>
            <CardHeader
              title="Operations"
              description="Defaults for scheduling and invoicing"
            />
            <div className="form-grid">
              <Field label="Currency">
                <select
                  value={settings.currency}
                  onChange={(event) =>
                    setSettings({ ...settings, currency: event.target.value })
                  }
                >
                  {["USD", "CAD", "GBP", "EUR", "AUD"].map((currency) => (
                    <option key={currency}>{currency}</option>
                  ))}
                </select>
              </Field>
              <Field label="Invoice prefix">
                <input
                  maxLength={8}
                  value={settings.invoicePrefix}
                  onChange={(event) =>
                    setSettings({
                      ...settings,
                      invoicePrefix: event.target.value.toUpperCase(),
                    })
                  }
                />
              </Field>
              <Field label="Default tax rate (%)">
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.1"
                  value={settings.defaultTaxRate * 100}
                  onChange={(event) =>
                    setSettings({
                      ...settings,
                      defaultTaxRate: Number(event.target.value) / 100,
                    })
                  }
                />
              </Field>
              <Field label="Cancellation notice (hours)">
                <input
                  type="number"
                  min="0"
                  max="336"
                  value={settings.cancellationHours}
                  onChange={(event) =>
                    setSettings({
                      ...settings,
                      cancellationHours: Number(event.target.value),
                    })
                  }
                />
              </Field>
              <Field label="Week starts">
                <select
                  value={settings.weekStartsOn}
                  onChange={(event) =>
                    setSettings({
                      ...settings,
                      weekStartsOn: Number(event.target.value) as 0 | 1,
                    })
                  }
                >
                  <option value={1}>Monday</option>
                  <option value={0}>Sunday</option>
                </select>
              </Field>
            </div>
          </Card>
          <div className="sticky-save">
            <span>Changes remain in this browser.</span>
            <Button type="submit">
              <Save size={17} /> Save settings
            </Button>
          </div>
        </form>
        <div className="settings-side">
          <Card>
            <CardHeader
              title="Local data"
              description="No cloud service is connected"
            />
            <div className="data-actions">
              <Button variant="secondary" onClick={exportBackup}>
                <ArrowDownToLine size={17} /> Export JSON backup
              </Button>
              <Button
                variant="secondary"
                onClick={() => inputRef.current?.click()}
              >
                <ArrowUpFromLine size={17} /> Import backup
              </Button>
              <input
                ref={inputRef}
                className="sr-only"
                type="file"
                accept=".json,application/json"
                onChange={importBackup}
              />
              <hr />
              {confirmReset ? (
                <div className="reset-confirm">
                  <p>
                    This replaces all current records with the fictional demo
                    dataset.
                  </p>
                  <div>
                    <Button
                      variant="secondary"
                      onClick={() => setConfirmReset(false)}
                    >
                      Cancel
                    </Button>
                    <Button variant="danger" onClick={doReset}>
                      Confirm reset
                    </Button>
                  </div>
                </div>
              ) : (
                <Button variant="danger" onClick={() => setConfirmReset(true)}>
                  <RotateCcw size={17} /> Reset demo data
                </Button>
              )}
            </div>
          </Card>
          <Card>
            <CardHeader title="Privacy posture" />
            <div className="privacy-note">
              <ShieldCheck size={26} />
              <p>
                <strong>Browser-local demo</strong>This app has no server,
                accounts, analytics, or third-party data exchange. Clearing site
                storage removes changes.
              </p>
            </div>
          </Card>
          <Card>
            <CardHeader title="Storage overview" />
            <div className="storage-list">
              <span>
                Students <strong>{data.students.length}</strong>
              </span>
              <span>
                Lessons <strong>{data.lessons.length}</strong>
              </span>
              <span>
                Invoices <strong>{data.invoices.length}</strong>
              </span>
              <span>
                Audit events <strong>{data.audit.length}</strong>
              </span>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

export function AuditPage() {
  const { data } = useApp();
  const [query, setQuery] = useState("");
  const events = data.audit.filter(
    (event) =>
      !query ||
      `${event.summary} ${event.action} ${event.actor}`
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  return (
    <div className="page">
      <PageHeader
        eyebrow="Administration"
        title="Audit trail"
        description="A local, append-first record of significant workspace changes."
      />
      <div className="toolbar">
        <SearchField
          value={query}
          onChange={setQuery}
          placeholder="Search events, actions, actors…"
        />
        <span className="result-count">{events.length} events retained</span>
      </div>
      <Card className="audit-card">
        <div className="audit-list">
          {events.map((event) => (
            <article key={event.id}>
              <span className="audit-dot" />
              <div>
                <strong>{event.summary}</strong>
                <p>
                  <Badge>{event.action}</Badge> {event.actor}
                </p>
              </div>
              <time>
                {shortDate(event.at)}
                <small>{time(event.at)}</small>
              </time>
            </article>
          ))}
        </div>
      </Card>
    </div>
  );
}
