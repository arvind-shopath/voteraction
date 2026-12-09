const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("electronAPI", {
    onNetworkStatus: (callback) => ipcRenderer.on("network-status", (_event, status) => callback(status)),
    checkConnectivity: () => ipcRenderer.invoke("check-connectivity"),
    getVersion: () => ipcRenderer.invoke("get-version"),
    reload: () => ipcRenderer.send("reload-window")
});
