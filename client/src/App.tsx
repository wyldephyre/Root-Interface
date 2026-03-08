import React, { useState } from "react";
import TabBar, { PanelId } from "./components/TabBar";
import Toast from "./components/Toast";
import StatusBoard from "./panels/StatusBoard";
import HealthTracker from "./panels/HealthTracker";
import TaskManager from "./panels/TaskManager";
import Calendar from "./panels/Calendar";

const panels: Record<PanelId, React.FC> = {
  status: StatusBoard,
  health: HealthTracker,
  tasks: TaskManager,
  calendar: Calendar,
};

const App: React.FC = () => {
  const [activePanel, setActivePanel] = useState<PanelId>("status");
  const Panel = panels[activePanel];

  return (
    <>
      <Panel />
      <TabBar active={activePanel} onSelect={setActivePanel} />
      <Toast />
    </>
  );
};

export default App;
