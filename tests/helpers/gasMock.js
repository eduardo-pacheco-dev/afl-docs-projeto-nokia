import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import vm from 'node:vm';

const here = dirname(fileURLToPath(import.meta.url));
const serverDir = resolve(here, '../../server');
const codeSource = readFileSync(resolve(serverDir, 'Code.js'), 'utf8');
const testsSource = readFileSync(resolve(serverDir, 'Tests.js'), 'utf8');

let spreadsheetId = 0;

function isEmpty(value) {
  return value === '' || value === null || value === undefined;
}

class FakeRange {
  constructor(sheet, row, col, numRows, numCols) {
    this.sheet = sheet;
    this.row = row;
    this.col = col;
    this.numRows = numRows;
    this.numCols = numCols;
  }

  getValues() {
    const values = [];

    for (let r = 0; r < this.numRows; r += 1) {
      const row = [];
      for (let c = 0; c < this.numCols; c += 1) {
        row.push(this.sheet.getCell(this.row + r, this.col + c));
      }
      values.push(row);
    }

    return values;
  }

  setValues(values) {
    values.forEach((row, rowIndex) => {
      row.forEach((value, colIndex) => {
        this.sheet.setCell(
          this.row + rowIndex,
          this.col + colIndex,
          value === null || value === undefined ? '' : value
        );
      });
    });

    return this;
  }

  setFontWeight() {
    return this;
  }

  setNumberFormat() {
    return this;
  }

  clearContent() {
    for (let r = 0; r < this.numRows; r += 1) {
      for (let c = 0; c < this.numCols; c += 1) {
        this.sheet.setCell(this.row + r, this.col + c, '');
      }
    }

    return this;
  }
}

class FakeSheet {
  constructor(spreadsheet, name) {
    this.spreadsheet = spreadsheet;
    this.name = name;
    this.data = [];
    this.maxRows = 1000;
    this.maxColumns = 26;
    this.frozenRows = 0;
  }

  getName() {
    return this.name;
  }

  setName(name) {
    this.name = name;
  }

  getCell(row, col) {
    const line = this.data[row - 1];
    return line && line[col - 1] !== undefined ? line[col - 1] : '';
  }

  setCell(row, col, value) {
    while (this.data.length < row) {
      this.data.push([]);
    }

    const line = this.data[row - 1];
    while (line.length < col) {
      line.push('');
    }

    line[col - 1] = value;
  }

  getRange(row, col, numRows = 1, numCols = 1) {
    return new FakeRange(this, row, col, numRows, numCols);
  }

  getLastRow() {
    let last = 0;

    this.data.forEach((line, index) => {
      if (line && line.some((value) => !isEmpty(value))) {
        last = index + 1;
      }
    });

    return last;
  }

  getMaxRows() {
    return this.maxRows;
  }

  getLastColumn() {
    let last = 0;

    this.data.forEach((line) => {
      if (line) {
        line.forEach((value, index) => {
          if (!isEmpty(value) && index + 1 > last) {
            last = index + 1;
          }
        });
      }
    });

    return last;
  }

  getMaxColumns() {
    return this.maxColumns;
  }

  deleteColumn(columnNumber) {
    this.data.forEach((line) => {
      if (line && line.length >= columnNumber) {
        line.splice(columnNumber - 1, 1);
      }
    });
  }

  insertColumnAfter(afterPosition) {
    this.data.forEach((line) => {
      if (line) {
        line.splice(afterPosition, 0, '');
      }
    });
  }

  hideColumns() {
    return this;
  }

  appendRow(values) {
    const row = this.getLastRow() + 1;

    values.forEach((value, index) => {
      this.setCell(row, index + 1, value);
    });
  }

  deleteRow(rowNumber) {
    this.deleteRows(rowNumber, 1);
  }

  deleteRows(startRow, howMany) {
    if (howMany <= 0) {
      return;
    }

    this.data.splice(startRow - 1, howMany);
  }

  clear() {
    this.data = [];
  }

  setFrozenRows(rows) {
    this.frozenRows = rows;
  }
}

class FakeSpreadsheet {
  constructor(name) {
    spreadsheetId += 1;
    this.id = `planilha-${spreadsheetId}`;
    this.name = name;
    this.sheets = [new FakeSheet(this, 'Sheet1')];
  }

  getId() {
    return this.id;
  }

  getName() {
    return this.name;
  }

  getUrl() {
    return `https://docs.google.com/spreadsheets/d/${this.id}/edit`;
  }

  getSheets() {
    return this.sheets;
  }

  getSheetByName(name) {
    return this.sheets.find((sheet) => sheet.getName() === name) || null;
  }

  insertSheet(name) {
    const sheet = new FakeSheet(this, name);
    this.sheets.push(sheet);
    return sheet;
  }
}

class FakeSpreadsheetApp {
  constructor() {
    this.spreadsheets = new Map();
  }

  create(name) {
    const spreadsheet = new FakeSpreadsheet(name);
    this.spreadsheets.set(spreadsheet.getId(), spreadsheet);
    return spreadsheet;
  }

  openById(id) {
    const spreadsheet = this.spreadsheets.get(id);

    if (!spreadsheet) {
      throw new Error(`Planilha não encontrada: ${id}`);
    }

    return spreadsheet;
  }

  getActiveSpreadsheet() {
    return null;
  }
}

class FakeProperties {
  constructor() {
    this.values = new Map();
  }

  getProperty(key) {
    return this.values.has(key) ? this.values.get(key) : null;
  }

  setProperty(key, value) {
    this.values.set(key, String(value));
  }

  deleteProperty(key) {
    this.values.delete(key);
  }
}

function createGas({ withTests = false } = {}) {
  const spreadsheetApp = new FakeSpreadsheetApp();
  const properties = new FakeProperties();
  const logs = [];
  let uuid = 0;

  const sandbox = {
    console: {
      log() {},
      error() {},
      warn() {},
    },
    SpreadsheetApp: spreadsheetApp,
    PropertiesService: {
      getScriptProperties: () => properties,
    },
    Utilities: {
      getUuid: () => {
        uuid += 1;
        return `00000000-0000-4000-8000-${String(uuid).padStart(12, '0')}`;
      },
    },
    LockService: {
      getScriptLock: () => ({
        waitLock() {},
        releaseLock() {},
      }),
    },
    Logger: {
      log: (...args) => {
        logs.push(args.map((arg) => String(arg)).join(' '));
      },
    },
    HtmlService: {
      createHtmlOutputFromFile: () => ({
        setTitle() {
          return this;
        },
        addMetaTag() {
          return this;
        },
        setXFrameOptionsMode() {
          return this;
        },
      }),
      XFrameOptionsMode: { ALLOWALL: 'ALLOWALL' },
    },
  };

  const context = vm.createContext(sandbox);
  const source = [
    codeSource,
    withTests ? testsSource : '',
    `
      globalThis.__api = {
        listarServicos,
        obterConfiguracoes,
        salvarConfiguracoes,
        criarServico,
        atualizarServico,
        excluirServico
      };
      globalThis.__internals = {
        getSheet_,
        getSpreadsheet_,
        PROP_SPREADSHEET_ID,
        PROP_TEST_SPREADSHEET_ID,
        SHEET_NAME,
        HEADERS,
        setTestOverride: (id) => {
          testSpreadsheetIdOverride_ = id || null;
        }
      };
      ${
        withTests
          ? `globalThis.__testApi = {
              configurarAmbienteTeste,
              executarTestesBackend,
              limparAmbienteTeste,
              obterStatusAmbienteTeste
            };`
          : ''
      }
    `,
  ].join('\n');

  vm.runInContext(source, context, { filename: 'gas-sandbox.js' });

  return {
    context,
    api: context.__api,
    internals: context.__internals,
    testApi: context.__testApi,
    spreadsheetApp,
    properties,
    logs,
  };
}

export { createGas };
