// =========================================================================
// PUSAT DATA INTEGRITI JAIS - GOOGLE APPS SCRIPT (GAS)
// REKA BENTUK MULTI-TAB MESRA CORS:
// Sheet 1: "Rekod Kes" / "Sheet1" (18 Lajur Standard Kes Integriti)
// Sheet 2: "Sheet2" / "Log Audit" (6 Lajur Log Audit Trail Pegawai)
// =========================================================================

function formatLogTimestamp(ts) {
  try {
    var d = ts ? new Date(ts) : new Date();
    if (isNaN(d.getTime())) d = new Date();
    return Utilities.formatDate(d, "Asia/Kuala_Lumpur", "yyyy-MM-dd HH:mm:ss");
  } catch (e) {
    return String(ts || new Date().toISOString());
  }
}

function getOrCreateSheets() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var allSheets = ss.getSheets();
  
  // 1. Sheet 1: Rekod Kes
  var caseSheet = null;
  var caseCandidates = ["rekod kes", "rekod", "kes", "sheet1", "sheet 1", "helaian1", "helaian 1", "data kes"];
  for (var i = 0; i < allSheets.length; i++) {
    var name = allSheets[i].getName().trim().toLowerCase();
    if (caseCandidates.indexOf(name) !== -1) {
      caseSheet = allSheets[i];
      break;
    }
  }
  if (!caseSheet) {
    caseSheet = allSheets[0];
  }
  
  // 2. Sheet 2: Log Audit Trail Pegawai
  var logSheet = null;
  var logCandidates = ["sheet2", "sheet 2", "log audit", "log", "audit", "audit trail", "log audit trail", "helaian2", "helaian 2", "audit log"];
  for (var j = 0; j < allSheets.length; j++) {
    var sName = allSheets[j].getName().trim().toLowerCase();
    if (logCandidates.indexOf(sName) !== -1) {
      logSheet = allSheets[j];
      break;
    }
  }
  
  // Jika tidak jumpa mengikut nama, tetapi ada lebih daripada 1 tab:
  if (!logSheet && allSheets.length > 1) {
    for (var k = 0; k < allSheets.length; k++) {
      if (allSheets[k].getSheetId() !== caseSheet.getSheetId()) {
        logSheet = allSheets[k];
        break;
      }
    }
  }
  
  // Jika masih tiada (hanya 1 tab dalam spreadsheet), bina Sheet2
  if (!logSheet) {
    try {
      logSheet = ss.insertSheet("Sheet2");
    } catch (err) {
      logSheet = ss.insertSheet("Log_Audit");
    }
  }
  
  // Inisialisasi Header Sheet 1 (Rekod Kes) jika belum wujud
  var caseHeaders = [
    "TAHUN", "BIL", "NO RUJUKAN KES", "SUMBER ADUAN/MAKLUMAT", "KES BERKAITAN", 
    "JENIS ADUAN", "NAMA PELAKU", "GRED PELAKU", "KUMPULAN KAKITANGAN", "BAHAGIAN", 
    "| 15(1)", "| 15(2)|", "J", "|TB", "Klasifikasi Kes", "ADUAN & SIASATAN KES", 
    "STATUS", "STATUS KES TERPERINCI"
  ];
  if (caseSheet.getLastRow() === 0) {
    caseSheet.appendRow(caseHeaders);
    caseSheet.getRange(1, 1, 1, caseHeaders.length).setFontWeight("bold").setBackground("#e0f2fe");
  }
  
  // Inisialisasi Header Sheet 2 (Log Audit Trail) jika belum wujud
  var logHeaders = [
    "ID LOG", "TARIKH & MASA (TIMESTAMP)", "NAMA PEGAWAI BERTUGAS", 
    "JENIS TINDAKAN (ACTION)", "NO RUJUKAN KES", "HURAIAN AKTIVITI / CATATAN AUDIT"
  ];
  if (logSheet.getLastRow() === 0) {
    logSheet.appendRow(logHeaders);
    logSheet.getRange(1, 1, 1, logHeaders.length).setFontWeight("bold").setBackground("#fef3c7");
  }
  
  return { ss: ss, caseSheet: caseSheet, logSheet: logSheet, caseHeaders: caseHeaders, logHeaders: logHeaders };
}

function doGet(e) {
  var action = e && e.parameter && e.parameter.action;
  var sheets = getOrCreateSheets();
  
  // Ujian Sambungan (Health check)
  if (action === "test") {
    return ContentService.createTextOutput(JSON.stringify({
      status: "success",
      message: "Sambungan Web App Google Sheets aktif dan disahkan!",
      sheet1: sheets.caseSheet.getName(),
      sheet2: sheets.logSheet.getName()
    })).setMimeType(ContentService.MimeType.JSON);
  }

  // 1. Bacaan Rekod Kes (Sheet 1)
  if (action === "read" || action === "readAll" || !action) {
    try {
      var sheet = sheets.caseSheet;
      var lastRow = sheet.getLastRow();
      if (lastRow <= 1) {
        return ContentService.createTextOutput(JSON.stringify([])).setMimeType(ContentService.MimeType.JSON);
      }
      
      var range = sheet.getRange(2, 1, lastRow - 1, 18);
      var values = range.getValues();
      var cases = values.map(function(row, index) {
        var statusField = row[16] || "Baru Didaftar";
        var statusTerperinci = row[17] || "";
        var steps = statusTerperinci.split(" | ");
        
        var langkah2 = undefined;
        var langkah3 = undefined;
        var langkah4 = undefined;
        
        for (var i = 1; i < steps.length; i++) {
          var stepVal = steps[i];
          if (stepVal.indexOf("Jksd:") !== -1) {
            langkah3 = stepVal.replace("Jksd: ", "").trim();
          } else if (stepVal === "Aktif" || stepVal === "Kes Ditutup / Selesai") {
            langkah4 = stepVal;
          } else if (stepVal === "Draf / Baru Didaftar" || stepVal === "Dibawa ke Jawatankuasa Menilai Maklumat (JMM)" || stepVal === "Dibawa ke Pengesanan dan Pengesahan" || stepVal === "Kes Ditutup @ Lain-Lain") {
            langkah2 = stepVal;
          }
        }
        
        return {
          id: String(index + 1),
          tahun: parseInt(row[0]) || new Date().getFullYear(),
          noRujukan: row[2] || "",
          sumber: row[3] || "",
          kesBerkaitan: row[4] || "",
          jenisAduan: row[5] || "",
          namaOka: row[6] || "",
          gred: row[7] || "",
          kumpulan: row[8] || "",
          bahagian: row[9] || "",
          jtb: (row[12] === "✔") ? "Ya" : "Tidak",
          proses: row[14] || "",
          status: statusField,
          langkah2Status: langkah2,
          langkah3Jksd: langkah3,
          langkah4Selesai: langkah4,
          tarikhAduan: row[0] + "-01-01"
        };
      });
      
      return ContentService.createTextOutput(JSON.stringify(cases)).setMimeType(ContentService.MimeType.JSON);
    } catch (err) {
      return ContentService.createTextOutput(JSON.stringify({ status: "error", message: err.toString() })).setMimeType(ContentService.MimeType.JSON);
    }
  }
  
  // 2. Bacaan Log Audit Trail Pegawai (Sheet 2)
  if (action === "readLogs") {
    try {
      var logSheet = sheets.logSheet;
      var lastRow = logSheet.getLastRow();
      if (lastRow <= 1) {
        return ContentService.createTextOutput(JSON.stringify([])).setMimeType(ContentService.MimeType.JSON);
      }
      
      var logRange = logSheet.getRange(2, 1, lastRow - 1, 6);
      var logValues = logRange.getValues();
      var logs = logValues.map(function(r) {
        return {
          id: String(r[0]),
          timestamp: String(r[1]),
          adminName: String(r[2]),
          action: String(r[3]),
          caseRef: String(r[4]),
          description: String(r[5])
        };
      });
      return ContentService.createTextOutput(JSON.stringify(logs)).setMimeType(ContentService.MimeType.JSON);
    } catch (err) {
      return ContentService.createTextOutput(JSON.stringify({ status: "error", message: err.toString() })).setMimeType(ContentService.MimeType.JSON);
    }
  }
  
  return HtmlService.createHtmlOutput(
    "<h3>Pusat Data Integriti JAIS - Google Sheets Integration</h3>" +
    "<p>Status Sambungan: <strong>AKTIF</strong></p>" +
    "<p>Sheet 1: " + sheets.caseSheet.getName() + " | Sheet 2: " + sheets.logSheet.getName() + "</p>"
  );
}

function doPost(e) {
  try {
    var data = {};
    if (e && e.postData && e.postData.contents) {
      data = JSON.parse(e.postData.contents);
    } else if (e && e.parameter && e.parameter.data) {
      data = JSON.parse(e.parameter.data);
    } else if (e && e.parameter) {
      data = e.parameter;
    }

    var sheets = getOrCreateSheets();
    var sheet = sheets.caseSheet;
    var logSheet = sheets.logSheet;
    var headers = sheets.caseHeaders;
    
    // TINDAKAN 0: Ujian Sambungan (Test Connection)
    if (data.action === "test") {
      return ContentService.createTextOutput(JSON.stringify({
        status: "success",
        message: "Sambungan Web App Google Sheets berjaya disahkan!",
        sheet1: sheet.getName(),
        sheet2: logSheet.getName()
      })).setMimeType(ContentService.MimeType.JSON);
    }

    // TINDAKAN 1: Log Audit Tunggal ke Sheet 2
    if (data.action === "logAudit") {
      var l = data.log || {};
      logSheet.appendRow([
        l.id || ("LOG-" + new Date().getTime()),
        formatLogTimestamp(l.timestamp),
        l.adminName || data.adminName || "Pegawai Bertugas",
        l.action ? l.action.toUpperCase() : "AUDIT",
        l.caseRef || "-",
        l.description || ""
      ]);
      return ContentService.createTextOutput(JSON.stringify({
        status: "success",
        message: "Log audit pegawai berjaya disimpan ke " + logSheet.getName() + "."
      })).setMimeType(ContentService.MimeType.JSON);
    }
    
    // TINDAKAN 2: Log Audit Pukal ke Sheet 2
    if (data.action === "syncLogs") {
      var logList = data.logs || [];
      // Kosongkan log lama (selepas baris header) untuk mengelakkan pertindihan
      if (logSheet.getLastRow() > 1) {
        logSheet.deleteRows(2, logSheet.getLastRow() - 1);
      }
      for (var i = 0; i < logList.length; i++) {
        var lg = logList[i];
        logSheet.appendRow([
          lg.id || ("LOG-" + (i + 1)),
          formatLogTimestamp(lg.timestamp),
          lg.adminName || data.adminName || "Pegawai Bertugas",
          lg.action ? lg.action.toUpperCase() : "AUDIT",
          lg.caseRef || "-",
          lg.description || ""
        ]);
      }
      return ContentService.createTextOutput(JSON.stringify({
        status: "success",
        message: "Berjaya menyelaraskan " + logList.length + " rekod audit ke " + logSheet.getName() + "."
      })).setMimeType(ContentService.MimeType.JSON);
    }
    
    // TINDAKAN 3: Selaras Pukal Semua Kes (Sheet 1) & Log Audit (Sheet 2)
    if (data.action === "syncAll") {
      if (sheet.getLastRow() > 1) {
        sheet.deleteRows(2, sheet.getLastRow() - 1);
      }
      
      var rows = (data.cases || []).map(function(item, index) {
        return mapCaseToRow(item, index + 1);
      });
      
      if (rows.length > 0) {
        for (var r = 0; r < rows.length; r++) {
          sheet.appendRow(rows[r]);
        }
      }
      
      // Jika data.logs turut dibekalkan, selaraskan sekali ke Sheet 2
      if (data.logs && data.logs.length > 0) {
        if (logSheet.getLastRow() > 1) {
          logSheet.deleteRows(2, logSheet.getLastRow() - 1);
        }
        for (var m = 0; m < data.logs.length; m++) {
          var lgItem = data.logs[m];
          logSheet.appendRow([
            lgItem.id || ("LOG-" + (m + 1)),
            formatLogTimestamp(lgItem.timestamp),
            lgItem.adminName || data.adminName || "Pegawai Bertugas",
            lgItem.action ? lgItem.action.toUpperCase() : "AUDIT",
            lgItem.caseRef || "-",
            lgItem.description || ""
          ]);
        }
      } else {
        // Catat entri audit automatik selaras pukal
        logSheet.appendRow([
          "LOG-" + new Date().getTime(),
          formatLogTimestamp(new Date()),
          data.adminName || "Pegawai Unit Integriti",
          "SELARAS_PUKAL",
          "SEMUA KES",
          "Penyelarasan pukal (" + rows.length + " kes) dimuat naik ke " + sheet.getName() + "."
        ]);
      }
      
      return ContentService.createTextOutput(JSON.stringify({
        status: "success",
        message: "Berjaya menyelaraskan " + rows.length + " kes ke " + sheet.getName() + " dan log audit ke " + logSheet.getName() + "."
      })).setMimeType(ContentService.MimeType.JSON);
    } 
    
    // TINDAKAN 4: Selaras Satu Kes (Sheet 1) & Rekod ke Sheet 2
    if (data.action === "syncSingle") {
      var item = data.caseRecord;
      var noRujukan = item.noRujukan;
      
      var lastRow = sheet.getLastRow();
      var foundRowIndex = -1;
      
      if (lastRow > 1) {
        var range = sheet.getRange(2, 3, lastRow - 1, 1);
        var values = range.getValues();
        for (var f = 0; f < values.length; f++) {
          if (values[f][0] === noRujukan) {
            foundRowIndex = f + 2;
            break;
          }
        }
      }
      
      var rowData = mapCaseToRow(item, foundRowIndex > 0 ? (foundRowIndex - 1) : (lastRow === 0 ? 1 : lastRow));
      
      if (foundRowIndex > 0) {
        var nextRange = sheet.getRange(foundRowIndex, 1, 1, headers.length);
        nextRange.setValues([rowData]);
      } else {
        sheet.appendRow(rowData);
      }
      
      // Catat audit automatik ke Sheet 2
      logSheet.appendRow([
        "LOG-" + new Date().getTime(),
        formatLogTimestamp(new Date()),
        data.adminName || "Pegawai Unit Integriti",
        foundRowIndex > 0 ? "KEMAS_KINI" : "DAFTAR_BAHARU",
        noRujukan,
        (foundRowIndex > 0 ? "Mengemaskini rekod kes " : "Mendaftar kes baharu ") + noRujukan + " ke " + sheet.getName() + "."
      ]);
      
      return ContentService.createTextOutput(JSON.stringify({
        status: "success",
        message: "Rekod untuk " + noRujukan + " berjaya dikemas kini di " + sheet.getName() + " dan log audit direkodkan di " + logSheet.getName() + ".",
        updatedRow: foundRowIndex > 0 ? foundRowIndex : sheet.getLastRow()
      })).setMimeType(ContentService.MimeType.JSON);
    }
    
    return ContentService.createTextOutput(JSON.stringify({
      status: "error",
      message: "Tindakan (action) tidak dikenali."
    })).setMimeType(ContentService.MimeType.JSON);
    
  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({
      status: "error",
      message: error.toString()
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

// Helper to map case record to array row
function mapCaseToRow(item, bil) {
  var col15_1 = "";
  var col15_2 = "";
  var colJ = "";
  var colTB = "";
  
  var prosesLower = (item.proses || "").toLowerCase();
  var kumpulanUpper = (item.kumpulan || "").toUpperCase();
  
  if (prosesLower === "tindakan tatatertib") {
    if (kumpulanUpper === "PNP" || kumpulanUpper.indexOf("PNP") !== -1 || kumpulanUpper.indexOf("P&P") !== -1) {
      col15_1 = "✔";
    } else {
      col15_2 = "✔";
    }
  } else if (prosesLower.indexOf("siasatan") !== -1 || prosesLower.indexOf("sahsiah") !== -1) {
    colJ = "✔";
  } else {
    colTB = "✔";
  }
  
  var statusTerperinci = item.status;
  if (item.langkah2Status) {
    statusTerperinci += " | " + item.langkah2Status;
  }
  if (item.langkah3Jksd) {
    statusTerperinci += " | Jksd: " + item.langkah3Jksd;
  }
  if (item.langkah4Selesai) {
    statusTerperinci += " | " + item.langkah4Selesai;
  }
  
  return [
    item.tahun || new Date().getFullYear(),
    bil,
    item.noRujukan || "",
    item.sumber || "",
    item.kesBerkaitan || "",
    item.jenisAduan || "",
    item.namaOka || "",
    item.gred || "",
    item.kumpulan || "",
    item.bahagian || "",
    col15_1,
    col15_2,
    colJ,
    colTB,
    item.proses || "",
    item.kesBerkaitan || item.jenisAduan || "",
    item.status || "",
    statusTerperinci
  ];
}
