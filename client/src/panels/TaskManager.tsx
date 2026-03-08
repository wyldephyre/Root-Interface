import React, { useState } from "react";
import { useTasks } from "../hooks/useTasks";
import LoadingSkeleton from "../components/LoadingSkeleton";
import OfflineBanner from "../components/OfflineBanner";
import StatusBadge from "../components/StatusBadge";
import { showToast } from "../components/Toast";
import { Task } from "@jessica-interface/gen-shared";

const LAYERS = ["", "MPOW", "WPMG", "Jessica", "Nexus"];
const STATUSES = ["", "Todo", "In Progress", "Blocked"];
const PRIORITIES = ["P1 Critical", "P2 High", "P3 Normal", "P4 Low"];
const LAYER_OPTIONS = ["MPOW", "WPMG", "Jessica", "Nexus"];

const FilterBar: React.FC<{
  layerFilter: string;
  statusFilter: string;
  onLayerChange: (v: string) => void;
  onStatusChange: (v: string) => void;
}> = ({ layerFilter, statusFilter, onLayerChange, onStatusChange }) => (
  <div style={{ display: "flex", gap: "var(--space-sm)", flexWrap: "wrap", marginBottom: "var(--space-md)" }}>
    {LAYERS.map((l) => (
      <button key={`l-${l}`} onClick={() => onLayerChange(l)} style={{ ...filterBtnStyle, ...(layerFilter === l ? filterActiveStyle : {}) }}>
        {l || "All Layers"}
      </button>
    ))}
    <div style={{ width: "var(--space-sm)" }} />
    {STATUSES.map((s) => (
      <button key={`s-${s}`} onClick={() => onStatusChange(s)} style={{ ...filterBtnStyle, ...(statusFilter === s ? filterActiveStyle : {}) }}>
        {s || "All Status"}
      </button>
    ))}
  </div>
);

const TaskCard: React.FC<{
  task: Task;
  onComplete: (id: string) => void;
}> = ({ task, onComplete }) => {
  const overdue = task.dueDate && new Date(task.dueDate) < new Date() && task.status !== "Done";
  return (
    <div style={taskCardStyle}>
      <div style={{ display: "flex", alignItems: "flex-start", gap: "var(--space-sm)" }}>
        {task.status !== "Done" && (
          <button
            onClick={() => onComplete(task.notionPageId)}
            style={checkboxStyle}
            aria-label={`Complete ${task.title}`}
          >
            &nbsp;
          </button>
        )}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 700, fontSize: "var(--font-size-base)", marginBottom: "var(--space-xs)", wordWrap: "break-word" }}>
            {task.title}
          </div>
          <div style={{ display: "flex", gap: "var(--space-sm)", flexWrap: "wrap", alignItems: "center" }}>
            <StatusBadge label={task.status} />
            <StatusBadge label={task.priority} />
            <span style={{ fontSize: "var(--font-size-sm)", color: layerColor(task.layer), fontWeight: 600 }}>{task.layer}</span>
            {task.dueDate && (
              <span style={{ fontSize: "var(--font-size-sm)", color: overdue ? "var(--status-blocked)" : "var(--text-secondary)", fontWeight: overdue ? 700 : 400 }}>
                Due: {task.dueDate}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const AddTaskModal: React.FC<{
  onClose: () => void;
  onCreate: (title: string, layer: string, priority: string, notes: string) => Promise<void>;
}> = ({ onClose, onCreate }) => {
  const [title, setTitle] = useState("");
  const [layer, setLayer] = useState("MPOW");
  const [priority, setPriority] = useState("P3 Normal");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const handleCreate = async () => {
    if (!title.trim()) return;
    setSaving(true);
    await onCreate(title.trim(), layer, priority, notes);
    setSaving(false);
    onClose();
  };

  return (
    <div style={overlayStyle} onClick={onClose}>
      <div style={modalStyle} onClick={(e) => e.stopPropagation()}>
        <h3 style={{ fontWeight: 700, marginBottom: "var(--space-md)" }}>New Task</h3>
        <div style={fieldGroup}>
          <label style={fieldLabel}>Title *</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} style={inputStyle} autoFocus />
        </div>
        <div style={fieldGroup}>
          <label style={fieldLabel}>Layer *</label>
          <select value={layer} onChange={(e) => setLayer(e.target.value)} style={inputStyle}>
            {LAYER_OPTIONS.map((l) => <option key={l} value={l}>{l}</option>)}
          </select>
        </div>
        <div style={fieldGroup}>
          <label style={fieldLabel}>Priority</label>
          <select value={priority} onChange={(e) => setPriority(e.target.value)} style={inputStyle}>
            {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
        <div style={fieldGroup}>
          <label style={fieldLabel}>Notes</label>
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} style={{ ...inputStyle, resize: "vertical" }} />
        </div>
        <div style={{ display: "flex", gap: "var(--space-sm)", marginTop: "var(--space-md)" }}>
          <button onClick={onClose} style={cancelBtnStyle}>Cancel</button>
          <button onClick={handleCreate} disabled={saving || !title.trim()} style={createBtnStyle}>
            {saving ? "Creating..." : "Create Task"}
          </button>
        </div>
      </div>
    </div>
  );
};

const TaskManager: React.FC = () => {
  const { tasks, loading, error, layerFilter, statusFilter, setLayerFilter, setStatusFilter, completeTask, createTask } = useTasks();
  const [showModal, setShowModal] = useState(false);

  const handleComplete = async (id: string) => {
    const err = await completeTask(id);
    if (err) showToast(err.errorMessage || "Could not complete task.", "error");
    else showToast("Task completed.", "success");
  };

  const handleCreate = async (title: string, layer: string, priority: string, notes: string) => {
    const err = await createTask(title, layer, priority, notes);
    if (err) showToast(err.errorMessage || "Could not create task.", "error");
    else showToast("Task created.", "success");
  };

  return (
    <div style={panelStyle}>
      <h2 style={titleStyle}>Tasks</h2>
      {error?.cachedData && <OfflineBanner timestamp={error.cacheTimestamp} />}
      <FilterBar layerFilter={layerFilter} statusFilter={statusFilter} onLayerChange={setLayerFilter} onStatusChange={setStatusFilter} />
      {loading && tasks.length === 0 ? (
        <LoadingSkeleton lines={6} height="3rem" />
      ) : tasks.length === 0 ? (
        <div style={{ color: "var(--text-muted)", padding: "var(--space-lg)", textAlign: "center" }}>No tasks found.</div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-sm)" }}>
          {tasks.map((t) => <TaskCard key={t.notionPageId} task={t} onComplete={handleComplete} />)}
        </div>
      )}
      <button onClick={() => setShowModal(true)} style={fabStyle} aria-label="Add task">+</button>
      {showModal && <AddTaskModal onClose={() => setShowModal(false)} onCreate={handleCreate} />}
    </div>
  );
};

function layerColor(layer: string): string {
  const map: Record<string, string> = { MPOW: "var(--layer-mpow)", WPMG: "var(--layer-wpmg)", Jessica: "var(--layer-jessica)", Nexus: "var(--layer-nexus)" };
  return map[layer] || "var(--text-secondary)";
}

const panelStyle: React.CSSProperties = { flex: 1, overflowY: "auto", padding: "var(--space-md)", position: "relative" };
const titleStyle: React.CSSProperties = { fontSize: "var(--font-size-xl)", fontWeight: 700, marginBottom: "var(--space-md)" };

const filterBtnStyle: React.CSSProperties = {
  background: "var(--bg-tertiary)", border: "1px solid var(--border-color)", color: "var(--text-secondary)",
  padding: "var(--space-xs) var(--space-sm)", borderRadius: "var(--radius)", cursor: "pointer",
  fontFamily: "var(--font-family)", fontSize: "var(--font-size-sm)", fontWeight: 600, minHeight: "var(--touch-target)",
};
const filterActiveStyle: React.CSSProperties = { background: "var(--btn-primary)", color: "var(--btn-primary-text)", borderColor: "var(--btn-primary)" };

const taskCardStyle: React.CSSProperties = {
  background: "var(--bg-surface)", borderRadius: "var(--radius)", padding: "var(--space-md)",
  border: "1px solid var(--border-subtle)",
};

const checkboxStyle: React.CSSProperties = {
  width: "var(--touch-target)", height: "var(--touch-target)", minWidth: "var(--touch-target)",
  border: "2px solid var(--text-secondary)", borderRadius: "var(--radius)", background: "transparent",
  cursor: "pointer", flexShrink: 0,
};

const fabStyle: React.CSSProperties = {
  position: "fixed", bottom: "calc(var(--tab-height) + var(--space-lg))", right: "var(--space-lg)",
  width: "56px", height: "56px", borderRadius: "50%", background: "var(--btn-primary)", color: "var(--btn-primary-text)",
  border: "none", fontSize: "28px", fontWeight: 700, cursor: "pointer", zIndex: 100,
  display: "flex", alignItems: "center", justifyContent: "center",
  boxShadow: "0 4px 12px rgba(0,0,0,0.4)",
};

const overlayStyle: React.CSSProperties = {
  position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 200,
  display: "flex", alignItems: "flex-end", justifyContent: "center",
};
const modalStyle: React.CSSProperties = {
  background: "var(--bg-secondary)", borderRadius: "var(--radius-lg) var(--radius-lg) 0 0",
  padding: "var(--space-lg)", width: "100%", maxWidth: "500px", maxHeight: "80vh", overflowY: "auto",
};
const fieldGroup: React.CSSProperties = { marginBottom: "var(--space-sm)" };
const fieldLabel: React.CSSProperties = { display: "block", fontWeight: 600, marginBottom: "var(--space-xs)", fontSize: "var(--font-size-sm)" };
const inputStyle: React.CSSProperties = {
  width: "100%", background: "var(--input-bg)", border: "1px solid var(--input-border)", borderRadius: "var(--radius)",
  color: "var(--text-primary)", padding: "var(--space-sm)", fontFamily: "var(--font-family)", fontSize: "var(--font-size-base)",
  minHeight: "var(--touch-target)",
};
const cancelBtnStyle: React.CSSProperties = {
  flex: 1, padding: "var(--space-sm)", background: "var(--bg-tertiary)", border: "1px solid var(--border-color)",
  color: "var(--text-primary)", borderRadius: "var(--radius)", cursor: "pointer", fontFamily: "var(--font-family)",
  fontSize: "var(--font-size-base)", fontWeight: 600, minHeight: "var(--touch-target)",
};
const createBtnStyle: React.CSSProperties = {
  flex: 2, padding: "var(--space-sm)", background: "var(--btn-primary)", color: "var(--btn-primary-text)",
  border: "none", borderRadius: "var(--radius)", cursor: "pointer", fontFamily: "var(--font-family)",
  fontSize: "var(--font-size-base)", fontWeight: 700, minHeight: "var(--touch-target)",
};

export default TaskManager;
