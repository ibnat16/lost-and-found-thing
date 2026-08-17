const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("campusFind", {
  getData: () => ipcRenderer.invoke("get-data"),
  addItem: (item) => ipcRenderer.invoke("add-item", item),
  claimItem: (payload) => ipcRenderer.invoke("claim-item", payload),
  updateClaim: (payload) => ipcRenderer.invoke("update-claim", payload),
  deleteItem: (id) => ipcRenderer.invoke("delete-item", id),
  resetData: () => ipcRenderer.invoke("reset-data")
});
