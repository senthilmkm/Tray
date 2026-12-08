const { migrate, emptyData, photoFileName } = require("../logic/storage");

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

function alreadyStored(uri, name) {
  return String(uri || "").replace(/\\/g, "/").endsWith("/pieces/" + name);
}

async function copyWithFile(uri, name) {
  try {
    const fs = require("expo-file-system");
    if (!fs.File || !fs.Directory || !fs.Paths || !fs.Paths.document) return "";
    const folder = new fs.Directory(fs.Paths.document, "pieces");
    if (!folder.exists) folder.create({ intermediates: true });
    const dest = new fs.File(folder, name);
    const source = new fs.File(uri);
    if (!source.exists) return uri;
    await source.copy(dest, { overwrite: true });
    return dest.uri || uri;
  } catch (error) {
    return "";
  }
}

async function copyWithLegacy(uri, name) {
  try {
    const legacy = require("expo-file-system/legacy");
    if (!legacy.documentDirectory || !legacy.copyAsync || !legacy.getInfoAsync) return uri;
    const folder = legacy.documentDirectory + "pieces/";
    const info = await legacy.getInfoAsync(folder);
    if (!info.exists) await legacy.makeDirectoryAsync(folder, { intermediates: true });
    const sourceInfo = await legacy.getInfoAsync(uri);
    if (!sourceInfo.exists) return uri;
    const dest = folder + name;
    await legacy.copyAsync({ from: uri, to: dest });
    return dest;
  } catch (error) {
    return uri;
  }
}

async function keepPhoto(uri, id) {
  const name = photoFileName(id);
  if (!uri || !name || alreadyStored(uri, name)) return uri || "";
  const copied = await copyWithFile(uri, name);
  if (copied) return copied;
  return copyWithLegacy(uri, name);
}

async function settlePhotos(data) {
  const pieces = [];
  let changed = false;
  for (let i = 0; i < data.pieces.length; i += 1) {
    const piece = data.pieces[i];
    const photo = await keepPhoto(piece.photo, piece.id);
    if (photo !== piece.photo) changed = true;
    pieces.push(Object.assign({}, piece, { photo }));
  }
  if (!changed) return data;
  return Object.assign({}, data, { pieces });
}

function holdFile() {
  keepFile = true;
}

async function loadBox() {
  try {
    return await readBox();
  } catch (error) {
    keepFile = true;
    return { data: emptyData(), preserved: true };
  }
}

async function readBox() {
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
    let data = migrated.data;
    try {
      const settled = await settlePhotos(data);
      if (settled !== data) {
        await file.write(JSON.stringify(settled));
        data = settled;
      }
    } catch (error) {
      data = migrated.data;
    }
    keepFile = false;
    return { data, preserved: false };
  } catch (error) {
    keepFile = true;
    return { data: emptyData(), preserved: true };
  }
}

async function saveBox(data) {
  const migrated = migrate(data);
  if (!migrated.ok || !migrated.data) return;
  const snapshot = migrated.data;
  memory = snapshot;
  if (keepFile) return;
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

module.exports = { loadBox, saveBox, keepPhoto, holdFile };
