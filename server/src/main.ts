import { rootServer, RootAppStartState } from "@rootsdk/server-app";
import { loadConfig } from "./config";
import { empireStatusService } from "./services/empireStatusService";
import { healthService } from "./services/healthService";
import { taskService } from "./services/taskService";
import { calendarService } from "./services/calendarService";

async function onStarting(_state: RootAppStartState) {
  loadConfig();
  rootServer.lifecycle.addService(empireStatusService);
  rootServer.lifecycle.addService(healthService);
  rootServer.lifecycle.addService(taskService);
  rootServer.lifecycle.addService(calendarService);
}

(async () => {
  await rootServer.lifecycle.start(onStarting);
})();
