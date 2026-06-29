const express = require("express");
const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");

const app = express();
const PORT = 3000;

// Folders
const CLIENT_DIR = __dirname;
const SERVER_DIR = path.join(__dirname, "..", "server");

// Files
const CONFIG_FILE = path.join(CLIENT_DIR, "configurations.json");
const INDEX_FILE = path.join(CLIENT_DIR, "index.html");

// Process holders
let mainExecutionProcess = null;
let logBuffer = [];

function addLog(message) {
  const timestamp = new Date().toISOString();
  const line = `[${timestamp}] ${message}`;
  logBuffer.push(line);

  if (logBuffer.length > 500) {
    logBuffer.shift();
  }

  console.log(line);
}

app.use(express.json({ limit: "10mb" }));
app.use(express.static(CLIENT_DIR));

// Home page
app.get("/", (req, res) => {
  res.sendFile(INDEX_FILE);
});

// Read config
app.get("/config", (req, res) => {
  try {
    const raw = fs.readFileSync(CONFIG_FILE, "utf8");
    const data = JSON.parse(raw);
    res.json(data);
  } catch (error) {
    res.status(500).json({
      message: "Could not read configurations.json",
      error: error.message
    });
  }
});

// Save config
app.post("/save-config", (req, res) => {
  try {
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(req.body, null, 2), "utf8");
    addLog("Configuration saved successfully.");
    res.json({
      message: "Configuration saved successfully."
    });
  } catch (error) {
    res.status(500).json({
      message: "Could not save configuration.",
      error: error.message
    });
  }
});

// Start main-execution.js from server folder
app.post("/start-main", (req, res) => {
  if (mainExecutionProcess) {
    return res.status(400).json({
      message: "main-execution.js is already running."
    });
  }

  mainExecutionProcess = spawn("node", ["main-execution.js"], {
    cwd: SERVER_DIR,
    shell: true
  });

  addLog("Started server/main-execution.js");

  mainExecutionProcess.stdout.on("data", (data) => {
    addLog(`[main-execution stdout] ${data.toString().trim()}`);
  });

  mainExecutionProcess.stderr.on("data", (data) => {
    addLog(`[main-execution stderr] ${data.toString().trim()}`);
  });

  mainExecutionProcess.on("error", (error) => {
    addLog(`Failed to start main-execution.js: ${error.message}`);
  });

  mainExecutionProcess.on("close", (code) => {
    addLog(`main-execution.js exited with code ${code}`);
    mainExecutionProcess = null;
  });

  res.json({
    message: "main-execution.js started successfully."
  });
});

// Run platform-simulator.js from client folder
app.post("/run-simulator", (req, res) => {
  const simulatorProcess = spawn("node", ["platform-simulator.js"], {
    cwd: CLIENT_DIR,
    shell: true
  });

  let stdout = "";
  let stderr = "";

  addLog("Started client/platform-simulator.js");

  simulatorProcess.stdout.on("data", (data) => {
    const text = data.toString();
    stdout += text;
    addLog(`[platform-simulator stdout] ${text.trim()}`);
  });

  simulatorProcess.stderr.on("data", (data) => {
    const text = data.toString();
    stderr += text;
    addLog(`[platform-simulator stderr] ${text.trim()}`);
  });

  simulatorProcess.on("error", (error) => {
    addLog(`Failed to start platform-simulator.js: ${error.message}`);
  });

  simulatorProcess.on("close", (code) => {
    addLog(`platform-simulator.js exited with code ${code}`);

    if (code !== 0) {
      return res.status(500).json({
        message: `platform-simulator.js failed with exit code ${code}`,
        stdout,
        stderr
      });
    }

    res.json({
      message: "platform-simulator.js finished successfully.",
      stdout,
      stderr
    });
  });
});

// Stop main-execution.js
app.post("/stop-main", (req, res) => {
  if (!mainExecutionProcess) {
    return res.status(400).json({
      message: "main-execution.js is not running."
    });
  }

  mainExecutionProcess.kill();
  addLog("Stopped main-execution.js");
  mainExecutionProcess = null;

  res.json({
    message: "main-execution.js stopped successfully."
  });
});

// Logs
app.get("/logs", (req, res) => {
  res.json({
    logs: logBuffer.join("\n")
  });
});

app.listen(PORT, () => {
  console.log(`Controller running at http://localhost:${PORT}`);
  addLog(`Controller started on port ${PORT}`);
});