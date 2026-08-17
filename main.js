const { app, BrowserWindow, ipcMain, dialog } = require("electron");
const path = require("path");
const fs = require("fs");

const dataFile = path.join(app.getPath("userData"), "data.json");

function ensureDataFile() {
  if (!fs.existsSync(dataFile)) {
    fs.writeFileSync(dataFile, JSON.stringify({
      items: [],
      claims: [],
      nextItemId: 1,
      nextClaimId: 1
    }, null, 2));
  }
}

function readData() {
  ensureDataFile();
  return JSON.parse(fs.readFileSync(dataFile, "utf8"));
}

function writeData(data) {
  fs.writeFileSync(dataFile, JSON.stringify(data, null, 2));
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1000,
    minHeight: 650,
    title: "CampusFind — Lost & Found",
    backgroundColor: "#f4f7fb",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  win.loadFile(path.join(__dirname, "src", "index.html"));
}

ipcMain.handle("get-data", () => readData());

ipcMain.handle("add-item", (_, item) => {
  const data = readData();
  const newItem = {
    id: data.nextItemId++,
    ...item,
    status: "Active",
    createdAt: new Date().toISOString()
  };
  data.items.unshift(newItem);
  writeData(data);
  return newItem;
});

ipcMain.handle("claim-item", (_, payload) => {
  const data = readData();
  const item = data.items.find(x => x.id === Number(payload.itemId));

  if (!item) return { ok: false, message: "Item not found." };
  if (item.status === "Claimed") return { ok: false, message: "This item is already claimed." };

  const claim = {
    id: data.nextClaimId++,
    itemId: item.id,
    claimantName: payload.claimantName,
    claimantEmail: payload.claimantEmail,
    message: payload.message || "",
    status: "Pending",
    createdAt: new Date().toISOString()
  };

  data.claims.unshift(claim);
  writeData(data);
  return { ok: true, claim };
});

ipcMain.handle("update-claim", (_, payload) => {
  const data = readData();
  const claim = data.claims.find(x => x.id === Number(payload.claimId));
  if (!claim) return { ok: false, message: "Claim not found." };

  claim.status = payload.status;

  if (payload.status === "Approved") {
    const item = data.items.find(x => x.id === claim.itemId);
    if (item) item.status = "Claimed";
  }

  writeData(data);
  return { ok: true };
});

ipcMain.handle("delete-item", (_, itemId) => {
  const data = readData();
  data.items = data.items.filter(x => x.id !== Number(itemId));
  data.claims = data.claims.filter(x => x.itemId !== Number(itemId));
  writeData(data);
  return { ok: true };
});

ipcMain.handle("reset-data", () => {
  writeData({ items: [], claims: [], nextItemId: 1, nextClaimId: 1 });
  return { ok: true };
});

app.whenReady().then(() => {
  ensureDataFile();
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
