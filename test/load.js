const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

function load() {
  const htmlPath = path.join(__dirname, "../docs/index.html");
  const html = fs.readFileSync(htmlPath, "utf8").replace('<script src="app.js"></script>', "");
  const dom = new JSDOM(html, {
    url: "http://localhost/docs/index.html",
    pretendToBeVisual: true
  });
  const { window } = dom;
  global.window = window;
  global.document = window.document;
  global.location = window.location;
  global.navigator = window.navigator;
  global.HTMLElement = window.HTMLElement;
  global.getComputedStyle = window.getComputedStyle.bind(window);
  global.requestAnimationFrame = (callback) => {
    callback();
    return 0;
  };
  global.cancelAnimationFrame = () => {};
  const appPath = require.resolve("../docs/app.js");
  delete require.cache[appPath];
  require(appPath);
  return window;
}

module.exports = { load };
