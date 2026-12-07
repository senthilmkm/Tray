const { migrate, emptyData } = require("../logic/storage");

let memory = null;
let keepFile = false;
let tail = Promise.resolve();

async function openFile() {
  let fs;
  try {
    fs = require("expo-file-system");
  } catch (error) {
    return null;
  }
  try {
    if (fs.File && fs.Paths && fs.Paths.document) {
      const file = new fs.File(fs.Paths.document, "tray.json");
      return {
        async read() {
          if (!file.exists) return null;
          return await file.text();
        },
        async write(text) {
          await file.write(text);
        }
      };
    }
  } catch (error) {
    return null;
  }
  try {
    const legacy = require("expo-file-system/legacy");
    const path = legacy.documentDirectory + "tray.json";
    return {
      async read() {
        const info = await legacy.getInfoAsync(path);
        if (!info.exists) return null;
        return legacy.readAsStringAsync(path);
      },
      async write(text) {
        await legacy.writeAsStringAsync(path, text);
      }
    };
  } catch (error) {
    return null;
  }
}

async function loadBox() {
  const file = await openFile();
  if (!file) {
    memory = memory || emptyData();
    keepFile = false;
    return { data: memory, preserved: false };
  }
  let raw;
  try {
    raw = await file.read();
  } catch (error) {
    keepFile = true;
    return { data: emptyData(), preserved: true };
  }
  if (raw == null) {
    keepFile = false;
    return { data: emptyData(), preserved: false };
  }
  try {
    const migrated = migrate(JSON.parse(raw));
    if (!migrated.ok) {
      keepFile = true;
      return { data: emptyData(), preserved: true };
    }
    keepFile = false;
    return { data: migrated.data, preserved: false };
  } catch (error) {
    keepFile = true;
    return { data: emptyData(), preserved: true };
  }
}

async function saveBox(data) {
  memory = data;
  if (keepFile) return;
  const snapshot = data;
  const job = tail.then(async () => {
    if (memory !== snapshot || keepFile) return;
    const file = await openFile();
    if (!file || memory !== snapshot || keepFile) return;
    try {
      await file.write(JSON.stringify(snapshot));
    } catch (error) {
      // Keep the previous file. A failed write must not erase the box.
    }
  });
  tail = job.catch(() => {});
  return job;
}

module.exports = { loadBox, saveBox };
