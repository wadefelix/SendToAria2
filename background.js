var browser = chrome;
browser.contextMenus.create({
  id: "send-to-aria2",
  title: "Send to Aria2 Directly",
  contexts: ["link"],
});
browser.contextMenus.create({
  id: "send-to-aria2-saveas",
  title: "Send to Aria2 Save As ...",
  contexts: ["link"],
});

var S2A2_Notification_ID = "S2A2-notification";
var S2A2_Notification_timeout_ID;
function S2A2_notify(title, cont) {
  browser.notifications
    .create(S2A2_Notification_ID, {
      type: "basic",
      iconUrl: browser.runtime.getURL("icons/s2a2_black_64.png"),
      title: title,
      message: cont,
    })
    .then(() => {
      S2A2_Notification_timeout_ID = setTimeout(() => {
        browser.notifications.clear(S2A2_Notification_ID);
      }, 5000);
    });
}

function S2A2_xmlhttpRequest(aria2server, aria2secret, dlurl, filename) {
  var dlparams = {};
  if (filename) dlparams["out"] = filename;

  jsonreq = {
    jsonrpc: "2.0",
    id: "qwer",
    method: "aria2.addUri",
    params: [[dlurl], dlparams],
  };
  if (aria2secret) {
    jsonreq.params.splice(0, 0, "token:" + aria2secret);
  }
  jsonreqstr = JSON.stringify(jsonreq);

  fetch(aria2server, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: jsonreqstr,
  })
    .then((response) => response.json())
    .then((data) => {
      // console.log("Success:", data);
      S2A2_notify(
        "SendToAria2 Successfully",
        "GID: " + data.result + (filename ? "\n" + filename : ""),
      );
    })
    .catch((error) => {
      //console.error("Error:", error);
      S2A2_notify("SendToAria2 ERROR", error.toString());
    });
}

function S2A2_mkjob(dlurl, filename) {
  var pr = browser.storage.local.get("aria2server");
  var pt = browser.storage.local.get("aria2secret");
  Promise.all([pr, pt])
    .then((res) => {
      S2A2_xmlhttpRequest(
        res[0]["aria2server"],
        res[1]["aria2secret"],
        dlurl,
        filename,
      );
    })
    .catch((reason) => {
      pr.then((res) => {
        S2A2_xmlhttpRequest(res["aria2server"], null, dlurl, filename);
      });
    });
}

browser.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "send-to-aria2-saveas") {
    // Examples: text and HTML to be copied.
    // const text = "This is text: " + info.linkUrl;
    // Always HTML-escape external input to avoid XSS.
    const safeUrl = escapeHTML(info.linkUrl);

    browser.tabs.sendMessage(tab.id, safeUrl);
  } else if (info.menuItemId === "send-to-aria2") {
    S2A2_mkjob(escapeHTML(info.linkUrl), null);
  }
});

browser.runtime.onMessage.addListener(function (info) {
  S2A2_mkjob(info.url, info.filename);
});

// https://gist.github.com/Rob--W/ec23b9d6db9e56b7e4563f1544e0d546
function escapeHTML(str) {
  // Note: string cast using String; may throw if `str` is non-serializable, e.g. a Symbol.
  // Most often this is not the case though.
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
