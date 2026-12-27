import { useState } from "react";
import { RefreshCw } from "lucide-react";
import { api, useData } from "../api";
import { Card, ErrorBanner, SelectField, inputClass, primaryBtn } from "../components/UI";

export default function AdminPage() {
  const [users = [], err, reloadUsers] = useData("/users");
  const [cats = [], , reloadCats] = useData("/categories");
  const [statusMsg, setStatusMsg] = useState("");
  const [actionErr, setActionErr] = useState("");
  const [newCat, setNewCat] = useState("");
  const [retraining, setRetraining] = useState(false);

  const runAction = async (promise, successText = "Saved") => {
    setActionErr("");
    setStatusMsg("");
    try {
      const res = await promise;
      setStatusMsg(successText);
      reloadUsers();
      reloadCats();
      return res;
    } catch (e) {
      setActionErr(e.message);
    }
  };

  const addCategory = async (e) => {
    e.preventDefault();
    if (!newCat.trim()) return;
    await runAction(api("/categories", "POST", { name: newCat.trim() }), `Category "${newCat.trim()}" added.`);
    setNewCat("");
  };

  const handleRetrain = async () => {
    setRetraining(true);
    setStatusMsg("Retraining model with admin feedback…");
    const res = await runAction(api("/retrain", "POST"), "Model retrained successfully.");
    if (res?.metrics?.best) {
      setStatusMsg(`Retrained! Best model: ${res.metrics.best} (F1: ${res.metrics.cv_f1_macro?.[res.metrics.best]})`);
    }
    setRetraining(false);
  };

  return (
    <div className="space-y-5">
      <ErrorBanner error={err || actionErr} />
      {statusMsg && (
        <p role="status" className="text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3.5 py-2.5">
          {statusMsg}
        </p>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Users & Roles" subtitle="Promote users to Agent or Admin">
          <div className="divide-y divide-stone-100">
            {users.map((u) => (
              <div key={u.id} className="py-2.5 flex justify-between gap-3 text-sm items-center">
                <span className="text-slate-800 truncate">{u.email}</span>
                <SelectField
                  label="Role"
                  options={["user", "agent", "admin"]}
                  value={u.role}
                  onChange={(e) =>
                    e.target.value && runAction(api(`/users/${u.id}`, "PATCH", { role: e.target.value }), "Role updated.")
                  }
                />
              </div>
            ))}
          </div>
        </Card>

        <Card title="Ticket Categories" subtitle="Manage categories available to the classifier">
          <form onSubmit={addCategory} className="flex gap-2">
            <input
              className={`${inputClass} flex-1`}
              placeholder="New category name"
              value={newCat}
              onChange={(e) => setNewCat(e.target.value)}
            />
            <button type="submit" className={primaryBtn}>
              Add
            </button>
          </form>
          <div className="divide-y divide-stone-100 pt-1">
            {cats.map((c) => (
              <div key={c} className="py-2 flex justify-between items-center text-sm">
                <span className="text-slate-700">{c}</span>
                <button
                  type="button"
                  className="text-xs font-medium text-red-700 hover:underline cursor-pointer"
                  onClick={() => runAction(api(`/categories/${encodeURIComponent(c)}`, "DELETE"), `Deleted "${c}".`)}
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card
        title="Model Retraining"
        subtitle="Incorporates admin-corrected tickets into the classifier. New categories require at least 10 corrected examples."
      >
        <button type="button" disabled={retraining} className={`${primaryBtn} inline-flex items-center gap-2`} onClick={handleRetrain}>
          <RefreshCw size={15} className={retraining ? "animate-spin" : ""} />
          {retraining ? "Retraining…" : "Retrain Model with Feedback"}
        </button>
      </Card>
    </div>
  );
}
