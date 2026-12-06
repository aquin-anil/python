export interface PythonErrorInfo {
  type: string;
  message: string;
  line: number;
}

export interface PythonRunResult {
  output: string;
  error: PythonErrorInfo | null;
  needsInputPrompt: string | null;
  steps: number;
  globals: Record<string, unknown>;
}

export interface PythonRunOptions {
  inputs?: string[];
  maxSteps?: number;
  echoInputInOutput?: boolean;
}

type TokenType =
  | "NUMBER"
  | "FLOAT"
  | "STRING"
  | "FSTRING"
  | "IDENT"
  | "KEYWORD"
  | "OP"
  | "NEWLINE"
  | "INDENT"
  | "DEDENT"
  | "EOF";

interface Token {
  type: TokenType;
  value: string;
  line: number;
}

const KEYWORDS = new Set([
  "False",
  "None",
  "True",
  "and",
  "as",
  "break",
  "class",
  "continue",
  "def",
  "del",
  "elif",
  "else",
  "except",
  "finally",
  "for",
  "from",
  "global",
  "if",
  "import",
  "in",
  "is",
  "lambda",
  "not",
  "or",
  "pass",
  "raise",
  "return",
  "try",
  "while",
]);

class PyError extends Error {
  pyType: string;
  line: number;
  constructor(pyType: string, message: string, line = 1) {
    super(message);
    this.pyType = pyType;
    this.line = line;
  }
}

class ReturnSignal {
  value: PyValue;
  constructor(value: PyValue) {
    this.value = value;
  }
}

class BreakSignal {}
class ContinueSignal {}

class InputRequiredSignal {
  prompt: string;
  constructor(prompt: string) {
    this.prompt = prompt;
  }
}

function unescapeString(raw: string): string {
  let out = "";
  for (let i = 0; i < raw.length; i++) {
    if (raw[i] === "\\" && i + 1 < raw.length) {
      const next = raw[i + 1];
      if (next === "n") {
        out += "\n";
        i++;
      } else if (next === "t") {
        out += "\t";
        i++;
      } else if (next === "r") {
        out += "\r";
        i++;
      } else if (next === "\\") {
        out += "\\";
        i++;
      } else if (next === "'") {
        out += "'";
        i++;
      } else if (next === '"') {
        out += '"';
        i++;
      } else {
        out += raw[i + 1];
        i++;
      }
    } else {
      out += raw[i];
    }
  }
  return out;
}

function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  const lines = source.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n");
  const indentStack: number[] = [0];
  let bracketDepth = 0;

  let lineIdx = 0;
  while (lineIdx < lines.length) {
    const lineNum = lineIdx + 1;
    const rawLine = lines[lineIdx];

    // Check if inside brackets or blank/comment line
    let pos = 0;
    let indent = 0;
    while (pos < rawLine.length && (rawLine[pos] === " " || rawLine[pos] === "\t")) {
      indent += rawLine[pos] === "\t" ? 4 : 1;
      pos++;
    }

    const trimmed = rawLine.slice(pos);
    if (trimmed === "" || trimmed.startsWith("#")) {
      lineIdx++;
      continue;
    }

    if (bracketDepth === 0) {
      const currentIndent = indentStack[indentStack.length - 1];
      if (indent > currentIndent) {
        indentStack.push(indent);
        tokens.push({ type: "INDENT", value: "", line: lineNum });
      } else if (indent < currentIndent) {
        while (indentStack.length > 1 && indentStack[indentStack.length - 1] > indent) {
          indentStack.pop();
          tokens.push({ type: "DEDENT", value: "", line: lineNum });
        }
        if (indentStack[indentStack.length - 1] !== indent) {
          throw new PyError(
            "IndentationError",
            "unindent does not match any outer indentation level",
            lineNum
          );
        }
      }
    }

    // Scan tokens on this line (handle multiline triple-quoted strings across lines)
    while (pos < rawLine.length) {
      const ch = rawLine[pos];

      if (ch === " " || ch === "\t") {
        pos++;
        continue;
      }

      if (ch === "#") {
        break;
      }

      // Check f-string or raw string prefix
      let isFString = false;
      let isRaw = false;
      let prefixLen = 0;
      if (
        (ch === "f" || ch === "F" || ch === "r" || ch === "R") &&
        pos + 1 < rawLine.length &&
        (rawLine[pos + 1] === '"' || rawLine[pos + 1] === "'")
      ) {
        isFString = ch === "f" || ch === "F";
        isRaw = ch === "r" || ch === "R";
        prefixLen = 1;
      } else if (
        pos + 2 < rawLine.length &&
        ((rawLine.slice(pos, pos + 2).toLowerCase() === "fr") ||
          (rawLine.slice(pos, pos + 2).toLowerCase() === "rf")) &&
        (rawLine[pos + 2] === '"' || rawLine[pos + 2] === "'")
      ) {
        isFString = true;
        isRaw = true;
        prefixLen = 2;
      }

      if (prefixLen > 0 || ch === '"' || ch === "'") {
        const quoteStart = pos + prefixLen;
        const quoteChar = rawLine[quoteStart];
        const isTriple =
          rawLine.slice(quoteStart, quoteStart + 3) === quoteChar.repeat(3);

        if (isTriple) {
          let strVal = "";
          let curPos = quoteStart + 3;
          let closed = false;
          while (lineIdx < lines.length) {
            const curLine = lines[lineIdx];
            const endIdx = curLine.indexOf(quoteChar.repeat(3), curPos);
            if (endIdx !== -1) {
              strVal += curLine.slice(curPos, endIdx);
              pos = endIdx + 3;
              closed = true;
              break;
            } else {
              strVal += curLine.slice(curPos) + "\n";
              lineIdx++;
              curPos = 0;
            }
          }
          if (!closed) {
            throw new PyError("SyntaxError", "EOF while scanning triple-quoted string literal", lineNum);
          }
          const finalStr = isRaw ? strVal : unescapeString(strVal);
          tokens.push({
            type: isFString ? "FSTRING" : "STRING",
            value: finalStr,
            line: lineNum,
          });
          continue;
        } else {
          let i = quoteStart + 1;
          let strVal = "";
          let closed = false;
          while (i < rawLine.length) {
            if (rawLine[i] === "\\" && i + 1 < rawLine.length) {
              strVal += rawLine[i] + rawLine[i + 1];
              i += 2;
            } else if (rawLine[i] === quoteChar) {
              closed = true;
              i++;
              break;
            } else {
              strVal += rawLine[i];
              i++;
            }
          }
          if (!closed) {
            throw new PyError("SyntaxError", "unterminated string literal", lineNum);
          }
          pos = i;
          const finalStr = isRaw ? strVal : unescapeString(strVal);
          tokens.push({
            type: isFString ? "FSTRING" : "STRING",
            value: finalStr,
            line: lineNum,
          });
          continue;
        }
      }

      // Numbers
      if (/[0-9]/.test(ch) || (ch === "." && pos + 1 < rawLine.length && /[0-9]/.test(rawLine[pos + 1]))) {
        const start = pos;
        let hasDot = false;
        while (pos < rawLine.length && (/[0-9_]/.test(rawLine[pos]) || (rawLine[pos] === "." && !hasDot))) {
          if (rawLine[pos] === ".") hasDot = true;
          pos++;
        }
        const numText = rawLine.slice(start, pos).replace(/_/g, "");
        tokens.push({
          type: hasDot ? "FLOAT" : "NUMBER",
          value: numText,
          line: lineNum,
        });
        continue;
      }

      // Identifiers & Keywords
      if (/[A-Za-z_]/.test(ch)) {
        const start = pos;
        while (pos < rawLine.length && /[A-Za-z0-9_]/.test(rawLine[pos])) {
          pos++;
        }
        const word = rawLine.slice(start, pos);
        tokens.push({
          type: KEYWORDS.has(word) ? "KEYWORD" : "IDENT",
          value: word,
          line: lineNum,
        });
        continue;
      }

      // Multi-char operators
      const three = rawLine.slice(pos, pos + 3);
      if (three === "//=" || three === "**=") {
        tokens.push({ type: "OP", value: three, line: lineNum });
        pos += 3;
        continue;
      }

      const two = rawLine.slice(pos, pos + 2);
      if (
        ["**", "//", "==", "!=", "<=", ">=", "+=", "-=", "*=", "/=", "%=", "->"].includes(two)
      ) {
        tokens.push({ type: "OP", value: two, line: lineNum });
        pos += 2;
        continue;
      }

      // Single-char operators & punctuation
      if ("+-*/%<>=()[]{},:.@".includes(ch)) {
        if ("([{".includes(ch)) bracketDepth++;
        if (")]}".includes(ch)) bracketDepth = Math.max(0, bracketDepth - 1);
        tokens.push({ type: "OP", value: ch, line: lineNum });
        pos++;
        continue;
      }

      throw new PyError("SyntaxError", `unexpected character '${ch}'`, lineNum);
    }

    if (bracketDepth === 0) {
      tokens.push({ type: "NEWLINE", value: "\n", line: lineNum });
    }
    lineIdx++;
  }

  while (indentStack.length > 1) {
    indentStack.pop();
    tokens.push({ type: "DEDENT", value: "", line: lines.length });
  }
  tokens.push({ type: "EOF", value: "", line: lines.length });
  return tokens;
}

// --- AST Types ---

type TargetNode =
  | { kind: "name"; name: string; line: number }
  | { kind: "tuple"; elements: TargetNode[]; line: number }
  | { kind: "index"; obj: ExprNode; index: ExprNode; line: number }
  | { kind: "attr"; obj: ExprNode; attr: string; line: number };

type StmtNode =
  | { kind: "expr"; expr: ExprNode; line: number }
  | { kind: "assign"; targets: TargetNode[]; value: ExprNode; op: string; line: number }
  | { kind: "if"; branches: Array<{ cond: ExprNode; body: StmtNode[] }>; elseBody: StmtNode[] | null; line: number }
  | { kind: "while"; cond: ExprNode; body: StmtNode[]; elseBody: StmtNode[] | null; line: number }
  | { kind: "for"; target: TargetNode; iter: ExprNode; body: StmtNode[]; elseBody: StmtNode[] | null; line: number }
  | { kind: "def"; name: string; params: ParamSpec[]; body: StmtNode[]; line: number }
  | { kind: "class"; name: string; base: ExprNode | null; body: StmtNode[]; line: number }
  | { kind: "return"; value: ExprNode | null; line: number }
  | { kind: "break"; line: number }
  | { kind: "continue"; line: number }
  | { kind: "pass"; line: number }
  | { kind: "global"; names: string[]; line: number }
  | { kind: "del"; target: TargetNode; line: number }
  | { kind: "import"; items: Array<{ module: string; alias: string }>; line: number }
  | { kind: "from_import"; module: string; items: Array<{ name: string; alias: string }>; line: number }
  | { kind: "try"; body: StmtNode[]; handlers: Array<{ typeName: string | null; alias: string | null; body: StmtNode[] }>; finallyBody: StmtNode[] | null; line: number }
  | { kind: "raise"; expr: ExprNode | null; line: number };

interface ParamSpec {
  name: string;
  defaultExpr: ExprNode | null;
  isVarArgs?: boolean;
  isKwArgs?: boolean;
}

interface CallArg {
  name?: string;
  value: ExprNode;
  isSpread?: boolean;
  isKwSpread?: boolean;
}

type ExprNode =
  | { kind: "num"; value: number; isFloat: boolean; line: number }
  | { kind: "str"; value: string; line: number }
  | { kind: "fstr"; template: string; line: number }
  | { kind: "bool"; value: boolean; line: number }
  | { kind: "none"; line: number }
  | { kind: "var"; name: string; line: number }
  | { kind: "list"; elements: ExprNode[]; line: number }
  | { kind: "tuple"; elements: ExprNode[]; line: number }
  | { kind: "dict"; entries: Array<{ key: ExprNode; value: ExprNode }>; line: number }
  | { kind: "set"; elements: ExprNode[]; line: number }
  | { kind: "list_comp"; expr: ExprNode; target: TargetNode; iter: ExprNode; cond: ExprNode | null; line: number }
  | { kind: "dict_comp"; keyExpr: ExprNode; valExpr: ExprNode; target: TargetNode; iter: ExprNode; cond: ExprNode | null; line: number }
  | { kind: "unary"; op: string; right: ExprNode; line: number }
  | { kind: "bin"; op: string; left: ExprNode; right: ExprNode; line: number }
  | { kind: "compare"; left: ExprNode; ops: string[]; rights: ExprNode[]; line: number }
  | { kind: "ternary"; body: ExprNode; cond: ExprNode; orelse: ExprNode; line: number }
  | { kind: "lambda"; params: ParamSpec[]; body: ExprNode; line: number }
  | { kind: "call"; callee: ExprNode; args: CallArg[]; line: number }
  | { kind: "attr"; obj: ExprNode; attr: string; line: number }
  | { kind: "subscript"; obj: ExprNode; index: ExprNode; line: number }
  | { kind: "slice"; obj: ExprNode; start: ExprNode | null; stop: ExprNode | null; step: ExprNode | null; line: number };

class Parser {
  private tokens: Token[];
  private pos = 0;

  constructor(tokens: Token[]) {
    this.tokens = tokens;
  }

  private peek(offset = 0): Token {
    return this.tokens[Math.min(this.pos + offset, this.tokens.length - 1)];
  }

  private advance(): Token {
    const tok = this.peek();
    if (tok.type !== "EOF") this.pos++;
    return tok;
  }

  private match(type: TokenType, value?: string): boolean {
    const tok = this.peek();
    if (tok.type !== type) return false;
    if (value !== undefined && tok.value !== value) return false;
    this.pos++;
    return true;
  }

  private expect(type: TokenType, value?: string, msg?: string): Token {
    const tok = this.peek();
    if (tok.type !== type || (value !== undefined && tok.value !== value)) {
      throw new PyError(
        "SyntaxError",
        msg || `expected '${value ?? type}', got '${tok.value || tok.type}'`,
        tok.line
      );
    }
    this.pos++;
    return tok;
  }

  private skipNewlines() {
    while (this.peek().type === "NEWLINE") this.pos++;
  }

  parseProgram(): StmtNode[] {
    const stmts: StmtNode[] = [];
    this.skipNewlines();
    while (this.peek().type !== "EOF") {
      stmts.push(this.parseStatement());
      this.skipNewlines();
    }
    return stmts;
  }

  private parseBlock(): StmtNode[] {
    this.expect("OP", ":", "expected ':' before indented block");
    if (this.peek().type !== "NEWLINE") {
      // Single-line suite
      const single = this.parseSimpleStatement();
      this.skipNewlines();
      return [single];
    }
    this.skipNewlines();
    this.expect("INDENT", undefined, "expected an indented block");
    const stmts: StmtNode[] = [];
    while (this.peek().type !== "DEDENT" && this.peek().type !== "EOF") {
      this.skipNewlines();
      if (this.peek().type === "DEDENT" || this.peek().type === "EOF") break;
      stmts.push(this.parseStatement());
      this.skipNewlines();
    }
    this.match("DEDENT");
    return stmts;
  }

  private parseStatement(): StmtNode {
    const tok = this.peek();
    if (tok.type === "KEYWORD") {
      if (tok.value === "if") return this.parseIf();
      if (tok.value === "while") return this.parseWhile();
      if (tok.value === "for") return this.parseFor();
      if (tok.value === "def") return this.parseDef();
      if (tok.value === "class") return this.parseClass();
      if (tok.value === "try") return this.parseTry();
    }
    const stmt = this.parseSimpleStatement();
    if (this.peek().type === "NEWLINE") this.advance();
    return stmt;
  }

  private parseSimpleStatement(): StmtNode {
    const tok = this.peek();
    const line = tok.line;
    if (tok.type === "KEYWORD") {
      if (tok.value === "return") {
        this.advance();
        if (this.peek().type === "NEWLINE" || this.peek().type === "EOF" || this.peek().type === "DEDENT") {
          return { kind: "return", value: null, line };
        }
        const val = this.parseTupleOrExpr();
        return { kind: "return", value: val, line };
      }
      if (tok.value === "break") {
        this.advance();
        return { kind: "break", line };
      }
      if (tok.value === "continue") {
        this.advance();
        return { kind: "continue", line };
      }
      if (tok.value === "pass") {
        this.advance();
        return { kind: "pass", line };
      }
      if (tok.value === "raise") {
        this.advance();
        if (this.peek().type === "NEWLINE" || this.peek().type === "EOF") {
          return { kind: "raise", expr: null, line };
        }
        return { kind: "raise", expr: this.parseExpr(), line };
      }
      if (tok.value === "global") {
        this.advance();
        const names: string[] = [this.expect("IDENT").value];
        while (this.match("OP", ",")) {
          names.push(this.expect("IDENT").value);
        }
        return { kind: "global", names, line };
      }
      if (tok.value === "del") {
        this.advance();
        const expr = this.parseExpr();
        return { kind: "del", target: this.exprToTarget(expr), line };
      }
      if (tok.value === "import") {
        this.advance();
        const items: Array<{ module: string; alias: string }> = [];
        do {
          const mod = this.expect("IDENT").value;
          let alias = mod;
          if (this.match("KEYWORD", "as")) {
            alias = this.expect("IDENT").value;
          }
          items.push({ module: mod, alias });
        } while (this.match("OP", ","));
        return { kind: "import", items, line };
      }
      if (tok.value === "from") {
        this.advance();
        const mod = this.expect("IDENT").value;
        this.expect("KEYWORD", "import");
        const items: Array<{ name: string; alias: string }> = [];
        do {
          const name = this.expect("IDENT").value;
          let alias = name;
          if (this.match("KEYWORD", "as")) {
            alias = this.expect("IDENT").value;
          }
          items.push({ name, alias });
        } while (this.match("OP", ","));
        return { kind: "from_import", module: mod, items, line };
      }
    }

    const first = this.parseTupleOrExpr();

    // Check augmented assignment
    const augOps = ["+=", "-=", "*=", "/=", "//=", "%=", "**="];
    if (this.peek().type === "OP" && augOps.includes(this.peek().value)) {
      const op = this.advance().value;
      const val = this.parseTupleOrExpr();
      return {
        kind: "assign",
        targets: [this.exprToTarget(first)],
        value: val,
        op,
        line,
      };
    }

    // Check standard assignment (possibly chained: a = b = 0)
    if (this.peek().type === "OP" && this.peek().value === "=") {
      const targets: TargetNode[] = [this.exprToTarget(first)];
      while (this.match("OP", "=")) {
        const rhs = this.parseTupleOrExpr();
        if (this.peek().type === "OP" && this.peek().value === "=") {
          targets.push(this.exprToTarget(rhs));
        } else {
          return { kind: "assign", targets, value: rhs, op: "=", line };
        }
      }
    }

    return { kind: "expr", expr: first, line };
  }

  private exprToTarget(expr: ExprNode): TargetNode {
    if (expr.kind === "var") return { kind: "name", name: expr.name, line: expr.line };
    if (expr.kind === "tuple" || expr.kind === "list") {
      return {
        kind: "tuple",
        elements: expr.elements.map((e) => this.exprToTarget(e)),
        line: expr.line,
      };
    }
    if (expr.kind === "subscript") {
      return { kind: "index", obj: expr.obj, index: expr.index, line: expr.line };
    }
    if (expr.kind === "attr") {
      return { kind: "attr", obj: expr.obj, attr: expr.attr, line: expr.line };
    }
    throw new PyError("SyntaxError", "cannot assign to expression", expr.line);
  }

  private parseIf(): StmtNode {
    const line = this.expect("KEYWORD", "if").line;
    const branches: Array<{ cond: ExprNode; body: StmtNode[] }> = [];
    const cond = this.parseExpr();
    const body = this.parseBlock();
    branches.push({ cond, body });

    this.skipNewlines();
    while (this.match("KEYWORD", "elif")) {
      const eCond = this.parseExpr();
      const eBody = this.parseBlock();
      branches.push({ cond: eCond, body: eBody });
      this.skipNewlines();
    }

    let elseBody: StmtNode[] | null = null;
    if (this.match("KEYWORD", "else")) {
      elseBody = this.parseBlock();
    }
    return { kind: "if", branches, elseBody, line };
  }

  private parseWhile(): StmtNode {
    const line = this.expect("KEYWORD", "while").line;
    const cond = this.parseExpr();
    const body = this.parseBlock();
    this.skipNewlines();
    let elseBody: StmtNode[] | null = null;
    if (this.match("KEYWORD", "else")) {
      elseBody = this.parseBlock();
    }
    return { kind: "while", cond, body, elseBody, line };
  }

  private parseFor(): StmtNode {
    const line = this.expect("KEYWORD", "for").line;
    const targetExpr = this.parseTargetExpr();
    const target = this.exprToTarget(targetExpr);
    this.expect("KEYWORD", "in", "expected 'in' in for loop");
    const iter = this.parseTupleOrExpr();
    const body = this.parseBlock();
    this.skipNewlines();
    let elseBody: StmtNode[] | null = null;
    if (this.match("KEYWORD", "else")) {
      elseBody = this.parseBlock();
    }
    return { kind: "for", target, iter, body, elseBody, line };
  }

  private parseTargetExpr(): ExprNode {
    const first = this.parsePrimary();
    if (this.peek().type === "OP" && this.peek().value === ",") {
      const elements: ExprNode[] = [first];
      while (this.match("OP", ",")) {
        if (this.peek().type === "KEYWORD" && this.peek().value === "in") break;
        elements.push(this.parsePrimary());
      }
      return { kind: "tuple", elements, line: first.line };
    }
    return first;
  }

  private parseParamList(endOp: string): ParamSpec[] {
    const params: ParamSpec[] = [];
    while (!(this.peek().type === "OP" && this.peek().value === endOp)) {
      if (this.match("OP", "**")) {
        const name = this.expect("IDENT").value;
        params.push({ name, defaultExpr: null, isKwArgs: true });
      } else if (this.match("OP", "*")) {
        const name = this.expect("IDENT").value;
        params.push({ name, defaultExpr: null, isVarArgs: true });
      } else {
        const name = this.expect("IDENT").value;
        let defaultExpr: ExprNode | null = null;
        if (this.match("OP", "=")) {
          defaultExpr = this.parseExpr();
        }
        params.push({ name, defaultExpr });
      }
      if (!this.match("OP", ",")) break;
    }
    return params;
  }

  private parseDef(): StmtNode {
    const line = this.expect("KEYWORD", "def").line;
    const name = this.expect("IDENT").value;
    this.expect("OP", "(");
    const params = this.parseParamList(")");
    this.expect("OP", ")");
    const body = this.parseBlock();
    return { kind: "def", name, params, body, line };
  }

  private parseClass(): StmtNode {
    const line = this.expect("KEYWORD", "class").line;
    const name = this.expect("IDENT").value;
    let base: ExprNode | null = null;
    if (this.match("OP", "(")) {
      if (!(this.peek().type === "OP" && this.peek().value === ")")) {
        base = this.parseExpr();
      }
      this.expect("OP", ")");
    }
    const body = this.parseBlock();
    return { kind: "class", name, base, body, line };
  }

  private parseTry(): StmtNode {
    const line = this.expect("KEYWORD", "try").line;
    const body = this.parseBlock();
    this.skipNewlines();
    const handlers: Array<{ typeName: string | null; alias: string | null; body: StmtNode[] }> = [];
    while (this.match("KEYWORD", "except")) {
      let typeName: string | null = null;
      let alias: string | null = null;
      if (this.peek().type === "IDENT") {
        typeName = this.advance().value;
        if (this.match("KEYWORD", "as")) {
          alias = this.expect("IDENT").value;
        }
      }
      const hBody = this.parseBlock();
      handlers.push({ typeName, alias, body: hBody });
      this.skipNewlines();
    }
    let finallyBody: StmtNode[] | null = null;
    if (this.match("KEYWORD", "finally")) {
      finallyBody = this.parseBlock();
    }
    return { kind: "try", body, handlers, finallyBody, line };
  }

  private parseTupleOrExpr(): ExprNode {
    const first = this.parseExpr();
    if (this.peek().type === "OP" && this.peek().value === ",") {
      const elements: ExprNode[] = [first];
      while (this.match("OP", ",")) {
        if (
          this.peek().type === "NEWLINE" ||
          this.peek().type === "EOF" ||
          this.peek().type === "OP" && ["=", ")", "]", ":"].includes(this.peek().value)
        ) {
          break;
        }
        elements.push(this.parseExpr());
      }
      return { kind: "tuple", elements, line: first.line };
    }
    return first;
  }

  parseExpr(): ExprNode {
    if (this.peek().type === "KEYWORD" && this.peek().value === "lambda") {
      const line = this.advance().line;
      const params = this.parseParamList(":");
      this.expect("OP", ":");
      const body = this.parseExpr();
      return { kind: "lambda", params, body, line };
    }
    const expr = this.parseOr();
    if (this.match("KEYWORD", "if")) {
      const cond = this.parseOr();
      this.expect("KEYWORD", "else", "expected 'else' in conditional expression");
      const orelse = this.parseExpr();
      return { kind: "ternary", body: expr, cond, orelse, line: expr.line };
    }
    return expr;
  }

  private parseOr(): ExprNode {
    let left = this.parseAnd();
    while (this.match("KEYWORD", "or")) {
      const right = this.parseAnd();
      left = { kind: "bin", op: "or", left, right, line: left.line };
    }
    return left;
  }

  private parseAnd(): ExprNode {
    let left = this.parseNot();
    while (this.match("KEYWORD", "and")) {
      const right = this.parseNot();
      left = { kind: "bin", op: "and", left, right, line: left.line };
    }
    return left;
  }

  private parseNot(): ExprNode {
    if (this.match("KEYWORD", "not")) {
      const line = this.peek().line;
      const right = this.parseNot();
      return { kind: "unary", op: "not", right, line };
    }
    return this.parseCompare();
  }

  private parseCompare(): ExprNode {
    const left = this.parseAddSub();
    const ops: string[] = [];
    const rights: ExprNode[] = [];

    while (true) {
      const tok = this.peek();
      if (tok.type === "OP" && ["==", "!=", "<", "<=", ">", ">="].includes(tok.value)) {
        ops.push(this.advance().value);
        rights.push(this.parseAddSub());
      } else if (tok.type === "KEYWORD" && tok.value === "in") {
        this.advance();
        ops.push("in");
        rights.push(this.parseAddSub());
      } else if (tok.type === "KEYWORD" && tok.value === "not" && this.peek(1).type === "KEYWORD" && this.peek(1).value === "in") {
        this.advance();
        this.advance();
        ops.push("not in");
        rights.push(this.parseAddSub());
      } else if (tok.type === "KEYWORD" && tok.value === "is") {
        this.advance();
        if (this.match("KEYWORD", "not")) {
          ops.push("is not");
        } else {
          ops.push("is");
        }
        rights.push(this.parseAddSub());
      } else {
        break;
      }
    }

    if (ops.length === 0) return left;
    return { kind: "compare", left, ops, rights, line: left.line };
  }

  private parseAddSub(): ExprNode {
    let left = this.parseMulDiv();
    while (this.peek().type === "OP" && (this.peek().value === "+" || this.peek().value === "-")) {
      const op = this.advance().value;
      const right = this.parseMulDiv();
      left = { kind: "bin", op, left, right, line: left.line };
    }
    return left;
  }

  private parseMulDiv(): ExprNode {
    let left = this.parseUnary();
    while (this.peek().type === "OP" && ["*", "/", "//", "%"].includes(this.peek().value)) {
      const op = this.advance().value;
      const right = this.parseUnary();
      left = { kind: "bin", op, left, right, line: left.line };
    }
    return left;
  }

  private parseUnary(): ExprNode {
    if (this.peek().type === "OP" && (this.peek().value === "-" || this.peek().value === "+")) {
      const tok = this.advance();
      const right = this.parseUnary();
      return { kind: "unary", op: tok.value, right, line: tok.line };
    }
    return this.parsePower();
  }

  private parsePower(): ExprNode {
    const left = this.parsePostfix();
    if (this.match("OP", "**")) {
      const right = this.parseUnary();
      return { kind: "bin", op: "**", left, right, line: left.line };
    }
    return left;
  }

  private parsePostfix(): ExprNode {
    let expr = this.parsePrimary();
    while (true) {
      if (this.match("OP", "(")) {
        const args: CallArg[] = [];
        while (!(this.peek().type === "OP" && this.peek().value === ")")) {
          if (this.match("OP", "**")) {
            args.push({ value: this.parseExpr(), isKwSpread: true });
          } else if (this.match("OP", "*")) {
            args.push({ value: this.parseExpr(), isSpread: true });
          } else if (
            this.peek().type === "IDENT" &&
            this.peek(1).type === "OP" &&
            this.peek(1).value === "="
          ) {
            const name = this.advance().value;
            this.advance();
            args.push({ name, value: this.parseExpr() });
          } else {
            args.push({ value: this.parseExpr() });
          }
          if (!this.match("OP", ",")) break;
        }
        this.expect("OP", ")");
        expr = { kind: "call", callee: expr, args, line: expr.line };
      } else if (this.match("OP", ".")) {
        const attr = this.expect("IDENT").value;
        expr = { kind: "attr", obj: expr, attr, line: expr.line };
      } else if (this.match("OP", "[")) {
        let start: ExprNode | null = null;
        let stop: ExprNode | null = null;
        let step: ExprNode | null = null;

        if (!(this.peek().type === "OP" && this.peek().value === ":")) {
          start = this.parseExpr();
        }
        if (this.match("OP", ":")) {
          if (!(this.peek().type === "OP" && [":", "]"].includes(this.peek().value))) {
            stop = this.parseExpr();
          }
          if (this.match("OP", ":")) {
            if (!(this.peek().type === "OP" && this.peek().value === "]")) {
              step = this.parseExpr();
            }
          }
          this.expect("OP", "]");
          expr = { kind: "slice", obj: expr, start, stop, step, line: expr.line };
        } else {
          this.expect("OP", "]");
          if (!start) throw new PyError("SyntaxError", "invalid subscript", expr.line);
          expr = { kind: "subscript", obj: expr, index: start, line: expr.line };
        }
      } else {
        break;
      }
    }
    return expr;
  }

  private parsePrimary(): ExprNode {
    const tok = this.peek();
    const line = tok.line;

    if (tok.type === "NUMBER") {
      this.advance();
      return { kind: "num", value: Number(tok.value), isFloat: false, line };
    }
    if (tok.type === "FLOAT") {
      this.advance();
      return { kind: "num", value: Number(tok.value), isFloat: true, line };
    }
    if (tok.type === "STRING") {
      this.advance();
      // Implicit adjacent string literal concatenation
      let val = tok.value;
      while (this.peek().type === "STRING") {
        val += this.advance().value;
      }
      return { kind: "str", value: val, line };
    }
    if (tok.type === "FSTRING") {
      this.advance();
      return { kind: "fstr", template: tok.value, line };
    }
    if (tok.type === "KEYWORD") {
      if (tok.value === "True") {
        this.advance();
        return { kind: "bool", value: true, line };
      }
      if (tok.value === "False") {
        this.advance();
        return { kind: "bool", value: false, line };
      }
      if (tok.value === "None") {
        this.advance();
        return { kind: "none", line };
      }
    }
    if (tok.type === "IDENT") {
      this.advance();
      return { kind: "var", name: tok.value, line };
    }

    // Parenthesized expression or Tuple
    if (this.match("OP", "(")) {
      if (this.match("OP", ")")) {
        return { kind: "tuple", elements: [], line };
      }
      const first = this.parseExpr();
      if (this.match("OP", ",")) {
        const elements: ExprNode[] = [first];
        while (!(this.peek().type === "OP" && this.peek().value === ")")) {
          elements.push(this.parseExpr());
          if (!this.match("OP", ",")) break;
        }
        this.expect("OP", ")");
        return { kind: "tuple", elements, line };
      }
      this.expect("OP", ")");
      return first;
    }

    // List literal or List comprehension
    if (this.match("OP", "[")) {
      if (this.match("OP", "]")) {
        return { kind: "list", elements: [], line };
      }
      const first = this.parseExpr();
      if (this.match("KEYWORD", "for")) {
        const target = this.exprToTarget(this.parseTargetExpr());
        this.expect("KEYWORD", "in");
        const iter = this.parseOr();
        let cond: ExprNode | null = null;
        if (this.match("KEYWORD", "if")) {
          cond = this.parseExpr();
        }
        this.expect("OP", "]");
        return { kind: "list_comp", expr: first, target, iter, cond, line };
      }
      const elements: ExprNode[] = [first];
      while (this.match("OP", ",")) {
        if (this.peek().type === "OP" && this.peek().value === "]") break;
        elements.push(this.parseExpr());
      }
      this.expect("OP", "]");
      return { kind: "list", elements, line };
    }

    // Dict or Set literal / comprehension
    if (this.match("OP", "{")) {
      if (this.match("OP", "}")) {
        return { kind: "dict", entries: [], line };
      }
      const first = this.parseExpr();
      if (this.match("OP", ":")) {
        const firstVal = this.parseExpr();
        if (this.match("KEYWORD", "for")) {
          const target = this.exprToTarget(this.parseTargetExpr());
          this.expect("KEYWORD", "in");
          const iter = this.parseOr();
          let cond: ExprNode | null = null;
          if (this.match("KEYWORD", "if")) {
            cond = this.parseExpr();
          }
          this.expect("OP", "}");
          return { kind: "dict_comp", keyExpr: first, valExpr: firstVal, target, iter, cond, line };
        }
        const entries: Array<{ key: ExprNode; value: ExprNode }> = [{ key: first, value: firstVal }];
        while (this.match("OP", ",")) {
          if (this.peek().type === "OP" && this.peek().value === "}") break;
          const k = this.parseExpr();
          this.expect("OP", ":");
          const v = this.parseExpr();
          entries.push({ key: k, value: v });
        }
        this.expect("OP", "}");
        return { kind: "dict", entries, line };
      } else {
        const elements: ExprNode[] = [first];
        while (this.match("OP", ",")) {
          if (this.peek().type === "OP" && this.peek().value === "}") break;
          elements.push(this.parseExpr());
        }
        this.expect("OP", "}");
        return { kind: "set", elements, line };
      }
    }

    throw new PyError("SyntaxError", `invalid syntax near '${tok.value || tok.type}'`, line);
  }
}

// --- Runtime Value Types ---

interface PyList {
  __type: "list";
  items: PyValue[];
}
interface PyTuple {
  __type: "tuple";
  items: PyValue[];
}
interface PyDict {
  __type: "dict";
  entries: Map<string, { key: PyValue; value: PyValue }>;
}
interface PySet {
  __type: "set";
  entries: Map<string, PyValue>;
}
interface PyRange {
  __type: "range";
  start: number;
  stop: number;
  step: number;
}
interface PyFunction {
  __type: "function";
  name: string;
  params: ParamSpec[];
  body: StmtNode[] | ExprNode;
  closure: Scope;
}
interface PyBuiltin {
  __type: "builtin";
  name: string;
  fn: (posArgs: PyValue[], kwArgs: Record<string, PyValue>, line: number) => PyValue;
}
interface PyBoundMethod {
  __type: "bound_method";
  self: PyValue;
  fn: PyFunction | PyBuiltin;
}
interface PyClass {
  __type: "class";
  name: string;
  base: PyClass | null;
  methods: Record<string, PyFunction>;
}
interface PyInstance {
  __type: "instance";
  cls: PyClass;
  attrs: Record<string, PyValue>;
}
interface PyModule {
  __type: "module";
  name: string;
  members: Record<string, PyValue>;
}
interface PyFloat {
  __type: "float";
  value: number;
}

type PyValue =
  | number
  | boolean
  | string
  | null
  | PyFloat
  | PyList
  | PyTuple
  | PyDict
  | PySet
  | PyRange
  | PyFunction
  | PyBuiltin
  | PyBoundMethod
  | PyClass
  | PyInstance
  | PyModule;

class Scope {
  vars: Map<string, PyValue> = new Map();
  globalsSet: Set<string> = new Set();
  parent: Scope | null;
  root: Scope;

  constructor(parent: Scope | null = null) {
    this.parent = parent;
    this.root = parent ? parent.root : this;
  }

  get(name: string): PyValue | undefined {
    if (this.globalsSet.has(name)) {
      return this.root.vars.get(name);
    }
    if (this.vars.has(name)) return this.vars.get(name);
    if (this.parent) return this.parent.get(name);
    return undefined;
  }

  has(name: string): boolean {
    if (this.globalsSet.has(name)) return this.root.vars.has(name);
    if (this.vars.has(name)) return true;
    if (this.parent) return this.parent.has(name);
    return false;
  }

  set(name: string, val: PyValue) {
    if (this.globalsSet.has(name)) {
      this.root.vars.set(name, val);
    } else {
      this.vars.set(name, val);
    }
  }

  delete(name: string): boolean {
    if (this.globalsSet.has(name)) return this.root.vars.delete(name);
    return this.vars.delete(name);
  }
}

function isFloatObj(v: PyValue): v is PyFloat {
  return typeof v === "object" && v !== null && (v as PyFloat).__type === "float";
}

function numVal(v: PyValue): number | null {
  if (typeof v === "number") return v;
  if (isFloatObj(v)) return v.value;
  if (typeof v === "boolean") return v ? 1 : 0;
  return null;
}

function makeFloat(n: number): PyFloat {
  return { __type: "float", value: n };
}

function pyKey(v: PyValue): string {
  if (v === null) return "none";
  if (typeof v === "boolean") return `num:${v ? 1 : 0}`;
  if (typeof v === "number") return `num:${v}`;
  if (isFloatObj(v)) return `num:${v.value}`;
  if (typeof v === "string") return `str:${v}`;
  if (typeof v === "object" && v.__type === "tuple") {
    return `tuple:(${v.items.map(pyKey).join(",")})`;
  }
  throw new PyError("TypeError", "unhashable type");
}

function pyTruthy(v: PyValue): boolean {
  if (v === null || v === false) return false;
  if (v === true) return true;
  if (typeof v === "number") return v !== 0;
  if (isFloatObj(v)) return v.value !== 0;
  if (typeof v === "string") return v.length > 0;
  if (typeof v === "object") {
    if (v.__type === "list" || v.__type === "tuple") return v.items.length > 0;
    if (v.__type === "dict" || v.__type === "set") return v.entries.size > 0;
    if (v.__type === "range") return rangeLength(v) > 0;
  }
  return true;
}

function rangeLength(r: PyRange): number {
  if (r.step > 0 && r.start < r.stop) {
    return Math.ceil((r.stop - r.start) / r.step);
  }
  if (r.step < 0 && r.start > r.stop) {
    return Math.ceil((r.start - r.stop) / -r.step);
  }
  return 0;
}

function pyEquals(a: PyValue, b: PyValue): boolean {
  if (a === b) return true;
  const na = numVal(a);
  const nb = numVal(b);
  if (na !== null && nb !== null) return na === nb;
  if (typeof a === "object" && a !== null && typeof b === "object" && b !== null) {
    if (a.__type === "list" && b.__type === "list") {
      return a.items.length === b.items.length && a.items.every((x, i) => pyEquals(x, b.items[i]));
    }
    if (a.__type === "tuple" && b.__type === "tuple") {
      return a.items.length === b.items.length && a.items.every((x, i) => pyEquals(x, b.items[i]));
    }
    if (a.__type === "dict" && b.__type === "dict") {
      if (a.entries.size !== b.entries.size) return false;
      for (const [k, entry] of a.entries.entries()) {
        const other = b.entries.get(k);
        if (!other || !pyEquals(entry.value, other.value)) return false;
      }
      return true;
    }
    if (a.__type === "set" && b.__type === "set") {
      if (a.entries.size !== b.entries.size) return false;
      for (const k of a.entries.keys()) {
        if (!b.entries.has(k)) return false;
      }
      return true;
    }
  }
  return false;
}

function pyRepr(v: PyValue): string {
  if (v === null) return "None";
  if (v === true) return "True";
  if (v === false) return "False";
  if (typeof v === "number") return String(v);
  if (isFloatObj(v)) {
    const s = String(v.value);
    return s.includes(".") || s.includes("e") ? s : `${s}.0`;
  }
  if (typeof v === "string") {
    return `'${v.replace(/\\/g, "\\\\").replace(/'/g, "\\'")}'`;
  }
  if (v.__type === "list") return `[${v.items.map(pyRepr).join(", ")}]`;
  if (v.__type === "tuple") {
    if (v.items.length === 1) return `(${pyRepr(v.items[0])},)`;
    return `(${v.items.map(pyRepr).join(", ")})`;
  }
  if (v.__type === "dict") {
    const pairs: string[] = [];
    for (const { key, value } of v.entries.values()) {
      pairs.push(`${pyRepr(key)}: ${pyRepr(value)}`);
    }
    return `{${pairs.join(", ")}}`;
  }
  if (v.__type === "set") {
    if (v.entries.size === 0) return "set()";
    return `{${Array.from(v.entries.values()).map(pyRepr).join(", ")}}`;
  }
  if (v.__type === "range") {
    return v.step === 1
      ? `range(${v.start}, ${v.stop})`
      : `range(${v.start}, ${v.stop}, ${v.step})`;
  }
  if (v.__type === "function") return `<function ${v.name}>`;
  if (v.__type === "builtin") return `<built-in function ${v.name}>`;
  if (v.__type === "class") return `<class '${v.name}'>`;
  if (v.__type === "instance") return `<${v.cls.name} object>`;
  if (v.__type === "module") return `<module '${v.name}'>`;
  return String(v);
}

function pyToJs(v: PyValue): unknown {
  if (v === null || typeof v === "boolean" || typeof v === "number" || typeof v === "string") {
    return v;
  }
  if (isFloatObj(v)) return v.value;
  if (v.__type === "list" || v.__type === "tuple") return v.items.map(pyToJs);
  if (v.__type === "set") return Array.from(v.entries.values()).map(pyToJs);
  if (v.__type === "dict") {
    const obj: Record<string, unknown> = {};
    for (const { key, value } of v.entries.values()) {
      obj[String(typeof key === "string" ? key : pyRepr(key))] = pyToJs(value);
    }
    return obj;
  }
  return pyRepr(v);
}

export function runPython(code: string, options: PythonRunOptions = {}): PythonRunResult {
  const maxSteps = options.maxSteps ?? 60000;
  const inputs = [...(options.inputs ?? [])];
  const echoInput = options.echoInputInOutput ?? false;
  let inputIndex = 0;
  let output = "";
  let steps = 0;

  const tick = (line: number) => {
    steps++;
    if (steps > maxSteps) {
      throw new PyError(
        "TimeoutError",
        "Your code ran for too many steps (maybe an infinite loop?). Check your while/for loop condition.",
        line
      );
    }
  };

  function pyStr(v: PyValue, line = 1): string {
    if (typeof v === "string") return v;
    if (typeof v === "object" && v !== null && v.__type === "instance") {
      const strMethod = findClassMethod(v.cls, "__str__");
      if (strMethod) {
        const res = callFunction(strMethod, [v], {}, line);
        return typeof res === "string" ? res : pyRepr(res);
      }
    }
    return pyRepr(v);
  }

  function findClassMethod(cls: PyClass | null, name: string): PyFunction | null {
    let cur = cls;
    while (cur) {
      if (cur.methods[name]) return cur.methods[name];
      cur = cur.base;
    }
    return null;
  }

  function toIterable(v: PyValue, line: number): PyValue[] {
    if (typeof v === "string") return Array.from(v);
    if (typeof v === "object" && v !== null) {
      if (v.__type === "list" || v.__type === "tuple") return [...v.items];
      if (v.__type === "set") return Array.from(v.entries.values());
      if (v.__type === "dict") return Array.from(v.entries.values()).map((e) => e.key);
      if (v.__type === "range") {
        const arr: number[] = [];
        if (v.step > 0) {
          for (let i = v.start; i < v.stop; i += v.step) arr.push(i);
        } else if (v.step < 0) {
          for (let i = v.start; i > v.stop; i += v.step) arr.push(i);
        }
        return arr;
      }
    }
    throw new PyError("TypeError", `'${pyTypeName(v)}' object is not iterable`, line);
  }

  function pyTypeName(v: PyValue): string {
    if (v === null) return "NoneType";
    if (typeof v === "boolean") return "bool";
    if (typeof v === "number") return "int";
    if (isFloatObj(v)) return "float";
    if (typeof v === "string") return "str";
    return v.__type;
  }

  function formatFStringValue(val: PyValue, spec: string, line: number): string {
    if (!spec) return pyStr(val, line);
    const floatMatch = spec.match(/^\.?(\d+)f$/);
    if (floatMatch) {
      const decimals = Number(floatMatch[1]);
      const n = numVal(val);
      if (n === null) throw new PyError("ValueError", "Unknown format code 'f' for non-number", line);
      return n.toFixed(decimals);
    }
    if (spec === ",") {
      const n = numVal(val);
      if (n !== null) return n.toLocaleString("en-US");
    }
    const commaFloat = spec.match(/^,\.(\d+)f$/);
    if (commaFloat) {
      const decimals = Number(commaFloat[1]);
      const n = numVal(val);
      if (n !== null) {
        return n.toLocaleString("en-US", {
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals,
        });
      }
    }
    const alignMatch = spec.match(/^([<>^])(\d+)$/);
    if (alignMatch) {
      const dir = alignMatch[1];
      const width = Number(alignMatch[2]);
      const s = pyStr(val, line);
      if (dir === ">") return s.padStart(width, " ");
      if (dir === "<") return s.padEnd(width, " ");
      const totalPad = Math.max(0, width - s.length);
      const leftPad = Math.floor(totalPad / 2);
      return " ".repeat(leftPad) + s + " ".repeat(totalPad - leftPad);
    }
    const padZero = spec.match(/^0(\d+)d$/);
    if (padZero) {
      const width = Number(padZero[1]);
      const n = numVal(val);
      if (n !== null) return String(Math.trunc(n)).padStart(width, "0");
    }
    return pyStr(val, line);
  }

  function evalFString(template: string, scope: Scope, line: number): string {
    let res = "";
    let i = 0;
    while (i < template.length) {
      if (template[i] === "{") {
        if (template[i + 1] === "{") {
          res += "{";
          i += 2;
          continue;
        }
        let depth = 1;
        let j = i + 1;
        let inQuote: string | null = null;
        while (j < template.length && depth > 0) {
          const c = template[j];
          if (inQuote) {
            if (c === "\\" && j + 1 < template.length) {
              j += 2;
              continue;
            }
            if (c === inQuote) inQuote = null;
          } else {
            if (c === "'" || c === '"') inQuote = c;
            else if (c === "{") depth++;
            else if (c === "}") depth--;
          }
          j++;
        }
        if (depth !== 0) {
          throw new PyError("SyntaxError", "f-string: single '{' is not allowed", line);
        }
        const inner = template.slice(i + 1, j - 1);
        // Split top-level ':' format spec if present outside brackets/quotes
        let exprPart = inner;
        let specPart = "";
        let bDepth = 0;
        let q: string | null = null;
        for (let k = 0; k < inner.length; k++) {
          const c = inner[k];
          if (q) {
            if (c === "\\") k++;
            else if (c === q) q = null;
          } else {
            if (c === "'" || c === '"') q = c;
            else if ("([{".includes(c)) bDepth++;
            else if (")]}".includes(c)) bDepth--;
            else if (c === ":" && bDepth === 0) {
              exprPart = inner.slice(0, k);
              specPart = inner.slice(k + 1);
              break;
            }
          }
        }
        const exprTokens = tokenize(exprPart);
        const exprParser = new Parser(exprTokens);
        const exprAst = exprParser.parseExpr();
        const val = evalExpr(exprAst, scope);
        res += formatFStringValue(val, specPart, line);
        i = j;
      } else if (template[i] === "}" && template[i + 1] === "}") {
        res += "}";
        i += 2;
      } else {
        res += template[i];
        i++;
      }
    }
    return res;
  }

  function callFunction(
    fn: PyFunction | PyBuiltin | PyBoundMethod | PyClass,
    posArgs: PyValue[],
    kwArgs: Record<string, PyValue>,
    line: number
  ): PyValue {
    if (fn.__type === "builtin") {
      return fn.fn(posArgs, kwArgs, line);
    }
    if (fn.__type === "bound_method") {
      return callFunction(fn.fn, [fn.self, ...posArgs], kwArgs, line);
    }
    if (fn.__type === "class") {
      const instance: PyInstance = { __type: "instance", cls: fn, attrs: {} };
      const initFn = findClassMethod(fn, "__init__");
      if (initFn) {
        callFunction(initFn, [instance, ...posArgs], kwArgs, line);
      }
      return instance;
    }

    const fnScope = new Scope(fn.closure);
    const usedKw = { ...kwArgs };
    let posIdx = 0;

    for (const param of fn.params) {
      if (param.isVarArgs) {
        const rest = posArgs.slice(posIdx);
        posIdx = posArgs.length;
        fnScope.set(param.name, { __type: "tuple", items: rest });
      } else if (param.isKwArgs) {
        const entries = new Map<string, { key: PyValue; value: PyValue }>();
        for (const [k, v] of Object.entries(usedKw)) {
          entries.set(pyKey(k), { key: k, value: v });
          delete usedKw[k];
        }
        fnScope.set(param.name, { __type: "dict", entries });
      } else {
        if (posIdx < posArgs.length) {
          fnScope.set(param.name, posArgs[posIdx++]);
        } else if (param.name in usedKw) {
          fnScope.set(param.name, usedKw[param.name]);
          delete usedKw[param.name];
        } else if (param.defaultExpr) {
          fnScope.set(param.name, evalExpr(param.defaultExpr, fn.closure));
        } else {
          throw new PyError(
            "TypeError",
            `${fn.name}() missing 1 required positional argument: '${param.name}'`,
            line
          );
        }
      }
    }

    if (posIdx < posArgs.length) {
      throw new PyError("TypeError", `${fn.name}() takes ${fn.params.length} positional arguments but ${posArgs.length} were given`, line);
    }
    const extraKeys = Object.keys(usedKw);
    if (extraKeys.length > 0) {
      throw new PyError("TypeError", `${fn.name}() got an unexpected keyword argument '${extraKeys[0]}'`, line);
    }

    if (!Array.isArray(fn.body)) {
      return evalExpr(fn.body, fnScope);
    }

    try {
      execBlock(fn.body, fnScope);
    } catch (sig) {
      if (sig instanceof ReturnSignal) {
        return sig.value;
      }
      throw sig;
    }
    return null;
  }

  function assignTarget(target: TargetNode, val: PyValue, scope: Scope, line: number) {
    if (target.kind === "name") {
      scope.set(target.name, val);
      return;
    }
    if (target.kind === "tuple") {
      const items = toIterable(val, line);
      if (items.length !== target.elements.length) {
        throw new PyError(
          "ValueError",
          `not enough or too many values to unpack (expected ${target.elements.length}, got ${items.length})`,
          line
        );
      }
      target.elements.forEach((el, idx) => assignTarget(el, items[idx], scope, line));
      return;
    }
    if (target.kind === "index") {
      const obj = evalExpr(target.obj, scope);
      const idx = evalExpr(target.index, scope);
      if (typeof obj === "object" && obj !== null) {
        if (obj.__type === "list") {
          const i = numVal(idx);
          if (i === null) throw new PyError("TypeError", "list indices must be integers", line);
          const realIdx = i < 0 ? obj.items.length + i : i;
          if (realIdx < 0 || realIdx >= obj.items.length) {
            throw new PyError("IndexError", "list assignment index out of range", line);
          }
          obj.items[realIdx] = val;
          return;
        }
        if (obj.__type === "dict") {
          obj.entries.set(pyKey(idx), { key: idx, value: val });
          return;
        }
      }
      throw new PyError("TypeError", `'${pyTypeName(obj)}' object does not support item assignment`, line);
    }
    if (target.kind === "attr") {
      const obj = evalExpr(target.obj, scope);
      if (typeof obj === "object" && obj !== null && obj.__type === "instance") {
        obj.attrs[target.attr] = val;
        return;
      }
      throw new PyError("AttributeError", `cannot set attribute '${target.attr}'`, line);
    }
  }

  function readTarget(target: TargetNode, scope: Scope, line: number): PyValue {
    if (target.kind === "name") {
      const v = scope.get(target.name);
      if (v === undefined) throw new PyError("NameError", `name '${target.name}' is not defined`, line);
      return v;
    }
    if (target.kind === "index") {
      return evalSubscript(evalExpr(target.obj, scope), evalExpr(target.index, scope), line);
    }
    if (target.kind === "attr") {
      return evalAttr(evalExpr(target.obj, scope), target.attr, line);
    }
    throw new PyError("SyntaxError", "invalid target for augmented assignment", line);
  }

  function evalBinOp(op: string, a: PyValue, b: PyValue, line: number): PyValue {
    const na = numVal(a);
    const nb = numVal(b);
    const eitherFloat = isFloatObj(a) || isFloatObj(b);

    if (op === "+") {
      if (na !== null && nb !== null) return eitherFloat ? makeFloat(na + nb) : na + nb;
      if (typeof a === "string" && typeof b === "string") return a + b;
      if (typeof a === "object" && a !== null && typeof b === "object" && b !== null) {
        if (a.__type === "list" && b.__type === "list") return { __type: "list", items: [...a.items, ...b.items] };
        if (a.__type === "tuple" && b.__type === "tuple") return { __type: "tuple", items: [...a.items, ...b.items] };
      }
      throw new PyError("TypeError", `unsupported operand type(s) for +: '${pyTypeName(a)}' and '${pyTypeName(b)}'`, line);
    }
    if (op === "-") {
      if (na !== null && nb !== null) return eitherFloat ? makeFloat(na - nb) : na - nb;
      throw new PyError("TypeError", `unsupported operand type(s) for -: '${pyTypeName(a)}' and '${pyTypeName(b)}'`, line);
    }
    if (op === "*") {
      if (na !== null && nb !== null) return eitherFloat ? makeFloat(na * nb) : na * nb;
      if (typeof a === "string" && typeof b === "number") return a.repeat(Math.max(0, b));
      if (typeof a === "number" && typeof b === "string") return b.repeat(Math.max(0, a));
      if (typeof a === "object" && a !== null && a.__type === "list" && typeof b === "number") {
        const res: PyValue[] = [];
        for (let i = 0; i < Math.max(0, b); i++) res.push(...a.items);
        return { __type: "list", items: res };
      }
      throw new PyError("TypeError", `unsupported operand type(s) for *: '${pyTypeName(a)}' and '${pyTypeName(b)}'`, line);
    }
    if (op === "/") {
      if (na !== null && nb !== null) {
        if (nb === 0) throw new PyError("ZeroDivisionError", "division by zero", line);
        return makeFloat(na / nb);
      }
      throw new PyError("TypeError", `unsupported operand type(s) for /: '${pyTypeName(a)}' and '${pyTypeName(b)}'`, line);
    }
    if (op === "//") {
      if (na !== null && nb !== null) {
        if (nb === 0) throw new PyError("ZeroDivisionError", "integer division or modulo by zero", line);
        const res = Math.floor(na / nb);
        return eitherFloat ? makeFloat(res) : res;
      }
      throw new PyError("TypeError", `unsupported operand type(s) for //`, line);
    }
    if (op === "%") {
      if (na !== null && nb !== null) {
        if (nb === 0) throw new PyError("ZeroDivisionError", "integer division or modulo by zero", line);
        const mod = ((na % nb) + nb) % nb;
        return eitherFloat ? makeFloat(mod) : mod;
      }
      throw new PyError("TypeError", `unsupported operand type(s) for %`, line);
    }
    if (op === "**") {
      if (na !== null && nb !== null) {
        const res = Math.pow(na, nb);
        return eitherFloat || nb < 0 ? makeFloat(res) : res;
      }
      throw new PyError("TypeError", `unsupported operand type(s) for **`, line);
    }
    throw new PyError("SyntaxError", `unknown operator ${op}`, line);
  }

  function evalSubscript(obj: PyValue, idx: PyValue, line: number): PyValue {
    if (typeof obj === "string") {
      const i = numVal(idx);
      if (i === null) throw new PyError("TypeError", "string indices must be integers", line);
      const realIdx = i < 0 ? obj.length + i : i;
      if (realIdx < 0 || realIdx >= obj.length) throw new PyError("IndexError", "string index out of range", line);
      return obj[realIdx];
    }
    if (typeof obj === "object" && obj !== null) {
      if (obj.__type === "list" || obj.__type === "tuple") {
        const i = numVal(idx);
        if (i === null) throw new PyError("TypeError", "sequence indices must be integers", line);
        const realIdx = i < 0 ? obj.items.length + i : i;
        if (realIdx < 0 || realIdx >= obj.items.length) throw new PyError("IndexError", "list index out of range", line);
        return obj.items[realIdx];
      }
      if (obj.__type === "dict") {
        const entry = obj.entries.get(pyKey(idx));
        if (!entry) throw new PyError("KeyError", pyRepr(idx), line);
        return entry.value;
      }
    }
    throw new PyError("TypeError", `'${pyTypeName(obj)}' object is not subscriptable`, line);
  }

  function evalSlice(
    obj: PyValue,
    startNode: ExprNode | null,
    stopNode: ExprNode | null,
    stepNode: ExprNode | null,
    scope: Scope,
    line: number
  ): PyValue {
    const startVal = startNode ? evalExpr(startNode, scope) : null;
    const stopVal = stopNode ? evalExpr(stopNode, scope) : null;
    const stepVal = stepNode ? evalExpr(stepNode, scope) : null;

    const step = stepVal === null ? 1 : numVal(stepVal);
    if (step === null || step === 0) throw new PyError("ValueError", "slice step cannot be zero", line);

    const len =
      typeof obj === "string"
        ? obj.length
        : typeof obj === "object" && obj !== null && (obj.__type === "list" || obj.__type === "tuple")
        ? obj.items.length
        : -1;
    if (len < 0) throw new PyError("TypeError", `'${pyTypeName(obj)}' object is not subscriptable`, line);

    const norm = (val: PyValue, def: number) => {
      if (val === null) return def;
      let n = numVal(val);
      if (n === null) throw new PyError("TypeError", "slice indices must be integers or None", line);
      if (n < 0) n += len;
      if (n < 0) return step > 0 ? 0 : -1;
      if (n >= len) return step > 0 ? len : len - 1;
      return n;
    };

    const start = norm(startVal, step > 0 ? 0 : len - 1);
    const stop = norm(stopVal, step > 0 ? len : -1);

    const indices: number[] = [];
    if (step > 0) {
      for (let i = start; i < stop; i += step) indices.push(i);
    } else {
      for (let i = start; i > stop; i += step) indices.push(i);
    }

    if (typeof obj === "string") {
      return indices.map((i) => obj[i]).join("");
    }
    if (typeof obj === "object" && obj !== null && obj.__type === "list") {
      return { __type: "list", items: indices.map((i) => obj.items[i]) };
    }
    if (typeof obj === "object" && obj !== null && obj.__type === "tuple") {
      return { __type: "tuple", items: indices.map((i) => obj.items[i]) };
    }
    return null;
  }

  function makeMethod(name: string, fn: (args: PyValue[], kw: Record<string, PyValue>, line: number) => PyValue): PyBuiltin {
    return { __type: "builtin", name, fn };
  }

  function evalAttr(obj: PyValue, attr: string, line: number): PyValue {
    if (typeof obj === "string") {
      const strMethods: Record<string, (args: PyValue[], kw: Record<string, PyValue>) => PyValue> = {
        upper: () => obj.toUpperCase(),
        lower: () => obj.toLowerCase(),
        title: () => obj.replace(/\b\w/g, (c) => c.toUpperCase()),
        capitalize: () => (obj.length ? obj[0].toUpperCase() + obj.slice(1).toLowerCase() : ""),
        strip: (args) => {
          if (args.length === 0) return obj.trim();
          const chars = String(args[0]).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
          return obj.replace(new RegExp(`^[${chars}]+|[${chars}]+$`, "g"), "");
        },
        lstrip: () => obj.trimStart(),
        rstrip: () => obj.trimEnd(),
        split: (args) => {
          if (args.length === 0) {
            const parts = obj.trim() === "" ? [] : obj.trim().split(/\s+/);
            return { __type: "list", items: parts };
          }
          const sep = String(args[0]);
          return { __type: "list", items: obj.split(sep) };
        },
        join: (args) => {
          const items = toIterable(args[0], line);
          return items.map((x) => pyStr(x, line)).join(obj);
        },
        replace: (args) => obj.split(String(args[0])).join(String(args[1])),
        find: (args) => obj.indexOf(String(args[0])),
        index: (args) => {
          const i = obj.indexOf(String(args[0]));
          if (i === -1) throw new PyError("ValueError", "substring not found", line);
          return i;
        },
        count: (args) => {
          const sub = String(args[0]);
          if (!sub) return obj.length + 1;
          return obj.split(sub).length - 1;
        },
        startswith: (args) => obj.startsWith(String(args[0])),
        endswith: (args) => obj.endsWith(String(args[0])),
        isdigit: () => obj.length > 0 && /^[0-9]+$/.test(obj),
        isalpha: () => obj.length > 0 && /^[A-Za-z]+$/.test(obj),
        isalnum: () => obj.length > 0 && /^[A-Za-z0-9]+$/.test(obj),
        isspace: () => obj.length > 0 && /^\s+$/.test(obj),
        zfill: (args) => obj.padStart(Number(args[0]), "0"),
        format: (args) => {
          let idx = 0;
          return obj.replace(/\{(\d*)\}/g, (_m, n) => {
            const v = n ? args[Number(n)] : args[idx++];
            return pyStr(v, line);
          });
        },
      };
      if (attr in strMethods) {
        return makeMethod(attr, (args, kw) => strMethods[attr](args, kw));
      }
      throw new PyError("AttributeError", `'str' object has no attribute '${attr}'`, line);
    }

    if (typeof obj === "object" && obj !== null) {
      if (obj.__type === "module") {
        if (attr in obj.members) return obj.members[attr];
        throw new PyError("AttributeError", `module '${obj.name}' has no attribute '${attr}'`, line);
      }

      if (obj.__type === "instance") {
        if (attr in obj.attrs) return obj.attrs[attr];
        const method = findClassMethod(obj.cls, attr);
        if (method) return { __type: "bound_method", self: obj, fn: method };
        throw new PyError("AttributeError", `'${obj.cls.name}' object has no attribute '${attr}'`, line);
      }

      if (obj.__type === "list") {
        const listMethods: Record<string, (args: PyValue[], kw: Record<string, PyValue>) => PyValue> = {
          append: (args) => {
            obj.items.push(args[0]);
            return null;
          },
          extend: (args) => {
            obj.items.push(...toIterable(args[0], line));
            return null;
          },
          insert: (args) => {
            const idx = numVal(args[0]) ?? 0;
            const pos = idx < 0 ? Math.max(0, obj.items.length + idx) : Math.min(obj.items.length, idx);
            obj.items.splice(pos, 0, args[1]);
            return null;
          },
          pop: (args) => {
            if (obj.items.length === 0) throw new PyError("IndexError", "pop from empty list", line);
            if (args.length === 0) return obj.items.pop()!;
            const idx = numVal(args[0]) ?? 0;
            const real = idx < 0 ? obj.items.length + idx : idx;
            if (real < 0 || real >= obj.items.length) throw new PyError("IndexError", "pop index out of range", line);
            return obj.items.splice(real, 1)[0];
          },
          remove: (args) => {
            const idx = obj.items.findIndex((x) => pyEquals(x, args[0]));
            if (idx === -1) throw new PyError("ValueError", "list.remove(x): x not in list", line);
            obj.items.splice(idx, 1);
            return null;
          },
          clear: () => {
            obj.items.length = 0;
            return null;
          },
          index: (args) => {
            const idx = obj.items.findIndex((x) => pyEquals(x, args[0]));
            if (idx === -1) throw new PyError("ValueError", `${pyRepr(args[0])} is not in list`, line);
            return idx;
          },
          count: (args) => obj.items.filter((x) => pyEquals(x, args[0])).length,
          sort: (_args, kw) => {
            const rev = kw.reverse ? pyTruthy(kw.reverse) : false;
            const keyFn = kw.key;
            obj.items.sort((a, b) => {
              const hasCallableKey = typeof keyFn === "object" && keyFn !== null && "__type" in keyFn;
              const ka = hasCallableKey ? callFunction(keyFn as PyFunction, [a], {}, line) : a;
              const kb = hasCallableKey ? callFunction(keyFn as PyFunction, [b], {}, line) : b;
              const cmp = compareValues(ka, kb, line);
              return rev ? -cmp : cmp;
            });
            return null;
          },
          reverse: () => {
            obj.items.reverse();
            return null;
          },
          copy: () => ({ __type: "list", items: [...obj.items] }),
        };
        if (attr in listMethods) {
          return makeMethod(attr, (args, kw) => listMethods[attr](args, kw));
        }
        throw new PyError("AttributeError", `'list' object has no attribute '${attr}'`, line);
      }

      if (obj.__type === "dict") {
        const dictMethods: Record<string, (args: PyValue[]) => PyValue> = {
          keys: () => ({ __type: "list", items: Array.from(obj.entries.values()).map((e) => e.key) }),
          values: () => ({ __type: "list", items: Array.from(obj.entries.values()).map((e) => e.value) }),
          items: () => ({
            __type: "list",
            items: Array.from(obj.entries.values()).map((e) => ({ __type: "tuple", items: [e.key, e.value] })),
          }),
          get: (args) => {
            const found = obj.entries.get(pyKey(args[0]));
            return found ? found.value : args.length > 1 ? args[1] : null;
          },
          pop: (args) => {
            const k = pyKey(args[0]);
            const found = obj.entries.get(k);
            if (found) {
              obj.entries.delete(k);
              return found.value;
            }
            if (args.length > 1) return args[1];
            throw new PyError("KeyError", pyRepr(args[0]), line);
          },
          update: (args) => {
            const other = args[0];
            if (typeof other === "object" && other !== null && other.__type === "dict") {
              for (const [k, v] of other.entries.entries()) obj.entries.set(k, v);
            }
            return null;
          },
          setdefault: (args) => {
            const k = pyKey(args[0]);
            const found = obj.entries.get(k);
            if (found) return found.value;
            const defVal = args.length > 1 ? args[1] : null;
            obj.entries.set(k, { key: args[0], value: defVal });
            return defVal;
          },
          clear: () => {
            obj.entries.clear();
            return null;
          },
          copy: () => ({ __type: "dict", entries: new Map(obj.entries) }),
        };
        if (attr in dictMethods) {
          return makeMethod(attr, (args) => dictMethods[attr](args));
        }
        throw new PyError("AttributeError", `'dict' object has no attribute '${attr}'`, line);
      }

      if (obj.__type === "set") {
        const setMethods: Record<string, (args: PyValue[]) => PyValue> = {
          add: (args) => {
            obj.entries.set(pyKey(args[0]), args[0]);
            return null;
          },
          remove: (args) => {
            const k = pyKey(args[0]);
            if (!obj.entries.has(k)) throw new PyError("KeyError", pyRepr(args[0]), line);
            obj.entries.delete(k);
            return null;
          },
          discard: (args) => {
            obj.entries.delete(pyKey(args[0]));
            return null;
          },
          clear: () => {
            obj.entries.clear();
            return null;
          },
          union: (args) => {
            const entries = new Map(obj.entries);
            for (const x of toIterable(args[0], line)) entries.set(pyKey(x), x);
            return { __type: "set", entries };
          },
          intersection: (args) => {
            const otherKeys = new Set(toIterable(args[0], line).map(pyKey));
            const entries = new Map<string, PyValue>();
            for (const [k, v] of obj.entries.entries()) {
              if (otherKeys.has(k)) entries.set(k, v);
            }
            return { __type: "set", entries };
          },
          difference: (args) => {
            const otherKeys = new Set(toIterable(args[0], line).map(pyKey));
            const entries = new Map<string, PyValue>();
            for (const [k, v] of obj.entries.entries()) {
              if (!otherKeys.has(k)) entries.set(k, v);
            }
            return { __type: "set", entries };
          },
        };
        if (attr in setMethods) {
          return makeMethod(attr, (args) => setMethods[attr](args));
        }
        throw new PyError("AttributeError", `'set' object has no attribute '${attr}'`, line);
      }
    }

    throw new PyError("AttributeError", `'${pyTypeName(obj)}' object has no attribute '${attr}'`, line);
  }

  function compareValues(a: PyValue, b: PyValue, line: number): number {
    const na = numVal(a);
    const nb = numVal(b);
    if (na !== null && nb !== null) return na - nb;
    if (typeof a === "string" && typeof b === "string") return a < b ? -1 : a > b ? 1 : 0;
    throw new PyError("TypeError", `'<' not supported between instances of '${pyTypeName(a)}' and '${pyTypeName(b)}'`, line);
  }

  function evalCompareOp(op: string, a: PyValue, b: PyValue, line: number): boolean {
    if (op === "==") return pyEquals(a, b);
    if (op === "!=") return !pyEquals(a, b);
    if (op === "is") return a === b;
    if (op === "is not") return a !== b;
    if (op === "in" || op === "not in") {
      let found = false;
      if (typeof b === "string") {
        if (typeof a !== "string") throw new PyError("TypeError", "'in <string>' requires string as left operand", line);
        found = b.includes(a);
      } else if (typeof b === "object" && b !== null && b.__type === "dict") {
        found = b.entries.has(pyKey(a));
      } else if (typeof b === "object" && b !== null && b.__type === "set") {
        found = b.entries.has(pyKey(a));
      } else {
        found = toIterable(b, line).some((item) => pyEquals(item, a));
      }
      return op === "in" ? found : !found;
    }
    const cmp = compareValues(a, b, line);
    if (op === "<") return cmp < 0;
    if (op === "<=") return cmp <= 0;
    if (op === ">") return cmp > 0;
    if (op === ">=") return cmp >= 0;
    return false;
  }

  function evalExpr(node: ExprNode, scope: Scope): PyValue {
    tick(node.line);
    switch (node.kind) {
      case "num":
        return node.isFloat ? makeFloat(node.value) : node.value;
      case "str":
        return node.value;
      case "fstr":
        return evalFString(node.template, scope, node.line);
      case "bool":
        return node.value;
      case "none":
        return null;
      case "var": {
        const val = scope.get(node.name);
        if (val === undefined) {
          throw new PyError("NameError", `name '${node.name}' is not defined`, node.line);
        }
        return val;
      }
      case "list":
        return { __type: "list", items: node.elements.map((e) => evalExpr(e, scope)) };
      case "tuple":
        return { __type: "tuple", items: node.elements.map((e) => evalExpr(e, scope)) };
      case "dict": {
        const entries = new Map<string, { key: PyValue; value: PyValue }>();
        for (const entry of node.entries) {
          const k = evalExpr(entry.key, scope);
          const v = evalExpr(entry.value, scope);
          entries.set(pyKey(k), { key: k, value: v });
        }
        return { __type: "dict", entries };
      }
      case "set": {
        const entries = new Map<string, PyValue>();
        for (const el of node.elements) {
          const v = evalExpr(el, scope);
          entries.set(pyKey(v), v);
        }
        return { __type: "set", entries };
      }
      case "list_comp": {
        const iterItems = toIterable(evalExpr(node.iter, scope), node.line);
        const result: PyValue[] = [];
        const compScope = new Scope(scope);
        for (const item of iterItems) {
          assignTarget(node.target, item, compScope, node.line);
          if (!node.cond || pyTruthy(evalExpr(node.cond, compScope))) {
            result.push(evalExpr(node.expr, compScope));
          }
        }
        return { __type: "list", items: result };
      }
      case "dict_comp": {
        const iterItems = toIterable(evalExpr(node.iter, scope), node.line);
        const entries = new Map<string, { key: PyValue; value: PyValue }>();
        const compScope = new Scope(scope);
        for (const item of iterItems) {
          assignTarget(node.target, item, compScope, node.line);
          if (!node.cond || pyTruthy(evalExpr(node.cond, compScope))) {
            const k = evalExpr(node.keyExpr, compScope);
            const v = evalExpr(node.valExpr, compScope);
            entries.set(pyKey(k), { key: k, value: v });
          }
        }
        return { __type: "dict", entries };
      }
      case "unary": {
        const r = evalExpr(node.right, scope);
        if (node.op === "not") return !pyTruthy(r);
        const n = numVal(r);
        if (n === null) throw new PyError("TypeError", `bad operand type for unary ${node.op}`, node.line);
        const val = node.op === "-" ? -n : n;
        return isFloatObj(r) ? makeFloat(val) : val;
      }
      case "bin": {
        if (node.op === "and") {
          const l = evalExpr(node.left, scope);
          return pyTruthy(l) ? evalExpr(node.right, scope) : l;
        }
        if (node.op === "or") {
          const l = evalExpr(node.left, scope);
          return pyTruthy(l) ? l : evalExpr(node.right, scope);
        }
        const l = evalExpr(node.left, scope);
        const r = evalExpr(node.right, scope);
        return evalBinOp(node.op, l, r, node.line);
      }
      case "compare": {
        let prev = evalExpr(node.left, scope);
        for (let i = 0; i < node.ops.length; i++) {
          const cur = evalExpr(node.rights[i], scope);
          if (!evalCompareOp(node.ops[i], prev, cur, node.line)) {
            return false;
          }
          prev = cur;
        }
        return true;
      }
      case "ternary": {
        return pyTruthy(evalExpr(node.cond, scope))
          ? evalExpr(node.body, scope)
          : evalExpr(node.orelse, scope);
      }
      case "lambda": {
        return {
          __type: "function",
          name: "<lambda>",
          params: node.params,
          body: node.body,
          closure: scope,
        };
      }
      case "attr": {
        return evalAttr(evalExpr(node.obj, scope), node.attr, node.line);
      }
      case "subscript": {
        return evalSubscript(evalExpr(node.obj, scope), evalExpr(node.index, scope), node.line);
      }
      case "slice": {
        return evalSlice(
          evalExpr(node.obj, scope),
          node.start,
          node.stop,
          node.step,
          scope,
          node.line
        );
      }
      case "call": {
        // Handle super()
        if (node.callee.kind === "var" && node.callee.name === "super" && node.args.length === 0) {
          const selfVal = scope.get("self");
          if (selfVal && typeof selfVal === "object" && selfVal.__type === "instance" && selfVal.cls.base) {
            const baseCls = selfVal.cls.base;
            const superProxy: PyInstance = {
              __type: "instance",
              cls: baseCls,
              attrs: selfVal.attrs,
            };
            // Bind methods to real selfVal!
            return {
              __type: "module",
              name: "super",
              members: Object.fromEntries(
                Object.entries(baseCls.methods).map(([mName, mFn]) => [
                  mName,
                  { __type: "bound_method", self: selfVal, fn: mFn } as PyBoundMethod,
                ])
              ),
            };
            void superProxy;
          }
        }

        const callee = evalExpr(node.callee, scope);
        if (
          typeof callee !== "object" ||
          callee === null ||
          !["function", "builtin", "bound_method", "class"].includes(callee.__type)
        ) {
          throw new PyError("TypeError", `'${pyTypeName(callee)}' object is not callable`, node.line);
        }
        const posArgs: PyValue[] = [];
        const kwArgs: Record<string, PyValue> = {};
        for (const arg of node.args) {
          const val = evalExpr(arg.value, scope);
          if (arg.isSpread) {
            posArgs.push(...toIterable(val, node.line));
          } else if (arg.isKwSpread) {
            if (typeof val === "object" && val !== null && val.__type === "dict") {
              for (const { key, value } of val.entries.values()) {
                kwArgs[String(key)] = value;
              }
            }
          } else if (arg.name) {
            kwArgs[arg.name] = val;
          } else {
            posArgs.push(val);
          }
        }
        return callFunction(
          callee as PyFunction | PyBuiltin | PyBoundMethod | PyClass,
          posArgs,
          kwArgs,
          node.line
        );
      }
    }
  }

  function buildModule(name: string, line: number): PyModule {
    if (name === "math") {
      return {
        __type: "module",
        name: "math",
        members: {
          pi: makeFloat(Math.PI),
          e: makeFloat(Math.E),
          sqrt: makeMethod("sqrt", (a) => makeFloat(Math.sqrt(numVal(a[0]) ?? 0))),
          pow: makeMethod("pow", (a) => makeFloat(Math.pow(numVal(a[0]) ?? 0, numVal(a[1]) ?? 0))),
          floor: makeMethod("floor", (a) => Math.floor(numVal(a[0]) ?? 0)),
          ceil: makeMethod("ceil", (a) => Math.ceil(numVal(a[0]) ?? 0)),
          fabs: makeMethod("fabs", (a) => makeFloat(Math.abs(numVal(a[0]) ?? 0))),
          sin: makeMethod("sin", (a) => makeFloat(Math.sin(numVal(a[0]) ?? 0))),
          cos: makeMethod("cos", (a) => makeFloat(Math.cos(numVal(a[0]) ?? 0))),
          tan: makeMethod("tan", (a) => makeFloat(Math.tan(numVal(a[0]) ?? 0))),
          log: makeMethod("log", (a) => makeFloat(Math.log(numVal(a[0]) ?? 1))),
          log10: makeMethod("log10", (a) => makeFloat(Math.log10(numVal(a[0]) ?? 1))),
          gcd: makeMethod("gcd", (a) => {
            let x = Math.abs(Math.trunc(numVal(a[0]) ?? 0));
            let y = Math.abs(Math.trunc(numVal(a[1]) ?? 0));
            while (y) {
              const t = y;
              y = x % y;
              x = t;
            }
            return x;
          }),
          factorial: makeMethod("factorial", (a) => {
            const n = Math.trunc(numVal(a[0]) ?? 0);
            let r = 1;
            for (let i = 2; i <= n; i++) r *= i;
            return r;
          }),
        },
      };
    }
    if (name === "random") {
      return {
        __type: "module",
        name: "random",
        members: {
          random: makeMethod("random", () => makeFloat(Math.random())),
          randint: makeMethod("randint", (a) => {
            const min = Math.trunc(numVal(a[0]) ?? 0);
            const max = Math.trunc(numVal(a[1]) ?? 0);
            return Math.floor(Math.random() * (max - min + 1)) + min;
          }),
          randrange: makeMethod("randrange", (a) => {
            const start = a.length === 1 ? 0 : Math.trunc(numVal(a[0]) ?? 0);
            const stop = a.length === 1 ? Math.trunc(numVal(a[0]) ?? 0) : Math.trunc(numVal(a[1]) ?? 0);
            return Math.floor(Math.random() * (stop - start)) + start;
          }),
          choice: makeMethod("choice", (a) => {
            const arr = toIterable(a[0], line);
            if (arr.length === 0) throw new PyError("IndexError", "Cannot choose from an empty sequence", line);
            return arr[Math.floor(Math.random() * arr.length)];
          }),
          shuffle: makeMethod("shuffle", (a) => {
            const lst = a[0];
            if (typeof lst === "object" && lst !== null && lst.__type === "list") {
              for (let i = lst.items.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [lst.items[i], lst.items[j]] = [lst.items[j], lst.items[i]];
              }
            }
            return null;
          }),
        },
      };
    }
    throw new PyError("ModuleNotFoundError", `No module named '${name}'`, line);
  }

  function execBlock(stmts: StmtNode[], scope: Scope) {
    for (const stmt of stmts) {
      execStmt(stmt, scope);
    }
  }

  function execStmt(stmt: StmtNode, scope: Scope) {
    tick(stmt.line);
    switch (stmt.kind) {
      case "pass":
        return;
      case "break":
        throw new BreakSignal();
      case "continue":
        throw new ContinueSignal();
      case "return":
        throw new ReturnSignal(stmt.value ? evalExpr(stmt.value, scope) : null);
      case "expr":
        evalExpr(stmt.expr, scope);
        return;
      case "global":
        for (const n of stmt.names) scope.globalsSet.add(n);
        return;
      case "del": {
        if (stmt.target.kind === "name") {
          scope.delete(stmt.target.name);
        } else if (stmt.target.kind === "index") {
          const obj = evalExpr(stmt.target.obj, scope);
          const idx = evalExpr(stmt.target.index, scope);
          if (typeof obj === "object" && obj !== null) {
            if (obj.__type === "list") {
              const i = numVal(idx) ?? 0;
              const real = i < 0 ? obj.items.length + i : i;
              obj.items.splice(real, 1);
            } else if (obj.__type === "dict") {
              obj.entries.delete(pyKey(idx));
            }
          }
        }
        return;
      }
      case "assign": {
        if (stmt.op === "=") {
          const val = evalExpr(stmt.value, scope);
          for (const t of stmt.targets) assignTarget(t, val, scope, stmt.line);
        } else {
          const binOp = stmt.op.slice(0, -1);
          const curVal = readTarget(stmt.targets[0], scope, stmt.line);
          const rhsVal = evalExpr(stmt.value, scope);
          const newVal = evalBinOp(binOp, curVal, rhsVal, stmt.line);
          assignTarget(stmt.targets[0], newVal, scope, stmt.line);
        }
        return;
      }
      case "if": {
        for (const branch of stmt.branches) {
          if (pyTruthy(evalExpr(branch.cond, scope))) {
            execBlock(branch.body, scope);
            return;
          }
        }
        if (stmt.elseBody) execBlock(stmt.elseBody, scope);
        return;
      }
      case "while": {
        let completedNormally = true;
        while (pyTruthy(evalExpr(stmt.cond, scope))) {
          tick(stmt.line);
          try {
            execBlock(stmt.body, scope);
          } catch (sig) {
            if (sig instanceof BreakSignal) {
              completedNormally = false;
              break;
            }
            if (sig instanceof ContinueSignal) continue;
            throw sig;
          }
        }
        if (completedNormally && stmt.elseBody) {
          execBlock(stmt.elseBody, scope);
        }
        return;
      }
      case "for": {
        const items = toIterable(evalExpr(stmt.iter, scope), stmt.line);
        let completedNormally = true;
        for (const item of items) {
          tick(stmt.line);
          assignTarget(stmt.target, item, scope, stmt.line);
          try {
            execBlock(stmt.body, scope);
          } catch (sig) {
            if (sig instanceof BreakSignal) {
              completedNormally = false;
              break;
            }
            if (sig instanceof ContinueSignal) continue;
            throw sig;
          }
        }
        if (completedNormally && stmt.elseBody) {
          execBlock(stmt.elseBody, scope);
        }
        return;
      }
      case "def": {
        const fn: PyFunction = {
          __type: "function",
          name: stmt.name,
          params: stmt.params,
          body: stmt.body,
          closure: scope,
        };
        scope.set(stmt.name, fn);
        return;
      }
      case "class": {
        let base: PyClass | null = null;
        if (stmt.base) {
          const bVal = evalExpr(stmt.base, scope);
          if (typeof bVal === "object" && bVal !== null && bVal.__type === "class") {
            base = bVal;
          } else {
            throw new PyError("TypeError", "base must be a class", stmt.line);
          }
        }
        const classScope = new Scope(scope);
        const methods: Record<string, PyFunction> = {};
        for (const s of stmt.body) {
          if (s.kind === "def") {
            methods[s.name] = {
              __type: "function",
              name: s.name,
              params: s.params,
              body: s.body,
              closure: classScope,
            };
          } else if (s.kind !== "pass") {
            execStmt(s, classScope);
          }
        }
        const cls: PyClass = { __type: "class", name: stmt.name, base, methods };
        scope.set(stmt.name, cls);
        return;
      }
      case "import": {
        for (const item of stmt.items) {
          scope.set(item.alias, buildModule(item.module, stmt.line));
        }
        return;
      }
      case "from_import": {
        const mod = buildModule(stmt.module, stmt.line);
        for (const item of stmt.items) {
          if (!(item.name in mod.members)) {
            throw new PyError("ImportError", `cannot import name '${item.name}' from '${stmt.module}'`, stmt.line);
          }
          scope.set(item.alias, mod.members[item.name]);
        }
        return;
      }
      case "raise": {
        if (!stmt.expr) throw new PyError("RuntimeError", "No active exception to reraise", stmt.line);
        const val = evalExpr(stmt.expr, scope);
        if (typeof val === "object" && val !== null && val.__type === "instance") {
          const msg = val.attrs["message"] ? pyStr(val.attrs["message"], stmt.line) : val.cls.name;
          throw new PyError(val.cls.name, msg, stmt.line);
        }
        throw new PyError("Exception", pyStr(val, stmt.line), stmt.line);
      }
      case "try": {
        try {
          execBlock(stmt.body, scope);
        } catch (err) {
          if (
            err instanceof ReturnSignal ||
            err instanceof BreakSignal ||
            err instanceof ContinueSignal ||
            err instanceof InputRequiredSignal
          ) {
            throw err;
          }
          if (err instanceof PyError) {
            let handled = false;
            for (const h of stmt.handlers) {
              if (h.typeName === null || h.typeName === "Exception" || h.typeName === err.pyType) {
                if (h.alias) scope.set(h.alias, err.message);
                execBlock(h.body, scope);
                handled = true;
                break;
              }
            }
            if (!handled) throw err;
          } else {
            throw err;
          }
        } finally {
          if (stmt.finallyBody) {
            execBlock(stmt.finallyBody, scope);
          }
        }
        return;
      }
    }
  }

  // Build global scope with Python built-ins
  const globalScope = new Scope(null);

  const registerBuiltin = (
    name: string,
    fn: (args: PyValue[], kw: Record<string, PyValue>, line: number) => PyValue
  ) => {
    globalScope.set(name, { __type: "builtin", name, fn });
  };

  registerBuiltin("print", (args, kw, line) => {
    const sep = kw.sep !== undefined ? pyStr(kw.sep, line) : " ";
    const end = kw.end !== undefined ? pyStr(kw.end, line) : "\n";
    output += args.map((a) => pyStr(a, line)).join(sep) + end;
    return null;
  });

  registerBuiltin("input", (args, _kw, line) => {
    const prompt = args.length > 0 ? pyStr(args[0], line) : "";
    if (prompt) output += prompt;
    if (inputIndex >= inputs.length) {
      throw new InputRequiredSignal(prompt);
    }
    const val = inputs[inputIndex++];
    if (echoInput) {
      output += val + "\n";
    }
    return val;
  });

  registerBuiltin("len", (args, _kw, line) => {
    const v = args[0];
    if (typeof v === "string") return v.length;
    if (typeof v === "object" && v !== null) {
      if (v.__type === "list" || v.__type === "tuple") return v.items.length;
      if (v.__type === "dict" || v.__type === "set") return v.entries.size;
      if (v.__type === "range") return rangeLength(v);
    }
    throw new PyError("TypeError", `object of type '${pyTypeName(v)}' has no len()`, line);
  });

  registerBuiltin("type", (args) => {
    const t = pyTypeName(args[0]);
    return `<class '${t}'>`;
  });

  registerBuiltin("int", (args, _kw, line) => {
    if (args.length === 0) return 0;
    const v = args[0];
    if (typeof v === "number") return Math.trunc(v);
    if (isFloatObj(v)) return Math.trunc(v.value);
    if (typeof v === "boolean") return v ? 1 : 0;
    if (typeof v === "string") {
      const trimmed = v.trim();
      if (!/^[+-]?\d+$/.test(trimmed)) {
        throw new PyError("ValueError", `invalid literal for int() with base 10: '${v}'`, line);
      }
      return parseInt(trimmed, 10);
    }
    throw new PyError("TypeError", `int() argument must be a string or a number`, line);
  });

  registerBuiltin("float", (args, _kw, line) => {
    if (args.length === 0) return makeFloat(0.0);
    const v = args[0];
    if (typeof v === "number") return makeFloat(v);
    if (isFloatObj(v)) return v;
    if (typeof v === "boolean") return makeFloat(v ? 1.0 : 0.0);
    if (typeof v === "string") {
      const n = Number(v.trim());
      if (v.trim() === "" || Number.isNaN(n)) {
        throw new PyError("ValueError", `could not convert string to float: '${v}'`, line);
      }
      return makeFloat(n);
    }
    throw new PyError("TypeError", `float() argument must be a string or a real number`, line);
  });

  registerBuiltin("str", (args, _kw, line) => (args.length === 0 ? "" : pyStr(args[0], line)));
  registerBuiltin("bool", (args) => (args.length === 0 ? false : pyTruthy(args[0])));
  registerBuiltin("list", (args, _kw, line) => ({
    __type: "list",
    items: args.length === 0 ? [] : toIterable(args[0], line),
  }));
  registerBuiltin("tuple", (args, _kw, line) => ({
    __type: "tuple",
    items: args.length === 0 ? [] : toIterable(args[0], line),
  }));
  registerBuiltin("set", (args, _kw, line) => {
    const entries = new Map<string, PyValue>();
    if (args.length > 0) {
      for (const x of toIterable(args[0], line)) entries.set(pyKey(x), x);
    }
    return { __type: "set", entries };
  });
  registerBuiltin("dict", (args, kw, line) => {
    const entries = new Map<string, { key: PyValue; value: PyValue }>();
    if (args.length > 0) {
      const src = args[0];
      if (typeof src === "object" && src !== null && src.__type === "dict") {
        for (const [k, v] of src.entries.entries()) entries.set(k, v);
      } else {
        for (const pair of toIterable(src, line)) {
          const items = toIterable(pair, line);
          entries.set(pyKey(items[0]), { key: items[0], value: items[1] });
        }
      }
    }
    for (const [k, v] of Object.entries(kw)) {
      entries.set(pyKey(k), { key: k, value: v });
    }
    return { __type: "dict", entries };
  });

  registerBuiltin("range", (args, _kw, line) => {
    let start = 0;
    let stop = 0;
    let step = 1;
    if (args.length === 1) {
      stop = numVal(args[0]) ?? 0;
    } else if (args.length === 2) {
      start = numVal(args[0]) ?? 0;
      stop = numVal(args[1]) ?? 0;
    } else if (args.length === 3) {
      start = numVal(args[0]) ?? 0;
      stop = numVal(args[1]) ?? 0;
      step = numVal(args[2]) ?? 1;
    } else {
      throw new PyError("TypeError", "range() takes 1 to 3 positional arguments", line);
    }
    if (step === 0) throw new PyError("ValueError", "range() arg 3 must not be zero", line);
    return { __type: "range", start, stop, step };
  });

  registerBuiltin("enumerate", (args, _kw, line) => {
    const items = toIterable(args[0], line);
    const start = args.length > 1 ? numVal(args[1]) ?? 0 : 0;
    return {
      __type: "list",
      items: items.map((item, idx) => ({ __type: "tuple", items: [start + idx, item] })),
    };
  });

  registerBuiltin("zip", (args, _kw, line) => {
    const lists = args.map((a) => toIterable(a, line));
    if (lists.length === 0) return { __type: "list", items: [] };
    const minLen = Math.min(...lists.map((l) => l.length));
    const items: PyValue[] = [];
    for (let i = 0; i < minLen; i++) {
      items.push({ __type: "tuple", items: lists.map((l) => l[i]) });
    }
    return { __type: "list", items };
  });

  registerBuiltin("map", (args, _kw, line) => {
    const fn = args[0] as PyFunction | PyBuiltin | PyClass;
    const items = toIterable(args[1], line);
    return { __type: "list", items: items.map((x) => callFunction(fn, [x], {}, line)) };
  });

  registerBuiltin("filter", (args, _kw, line) => {
    const fn = args[0];
    const items = toIterable(args[1], line);
    return {
      __type: "list",
      items: items.filter((x) =>
        fn === null ? pyTruthy(x) : pyTruthy(callFunction(fn as PyFunction, [x], {}, line))
      ),
    };
  });

  registerBuiltin("sorted", (args, kw, line) => {
    const items = [...toIterable(args[0], line)];
    const rev = kw.reverse ? pyTruthy(kw.reverse) : false;
    const keyFn = kw.key;
    items.sort((a, b) => {
      const ka = keyFn ? callFunction(keyFn as PyFunction, [a], {}, line) : a;
      const kb = keyFn ? callFunction(keyFn as PyFunction, [b], {}, line) : b;
      const cmp = compareValues(ka, kb, line);
      return rev ? -cmp : cmp;
    });
    return { __type: "list", items };
  });

  registerBuiltin("reversed", (args, _kw, line) => ({
    __type: "list",
    items: [...toIterable(args[0], line)].reverse(),
  }));

  registerBuiltin("sum", (args, _kw, line) => {
    const items = toIterable(args[0], line);
    let total = args.length > 1 ? numVal(args[1]) ?? 0 : 0;
    let hasFloat = isFloatObj(args[1]);
    for (const x of items) {
      const n = numVal(x);
      if (n === null) throw new PyError("TypeError", "unsupported operand type(s) for sum()", line);
      if (isFloatObj(x)) hasFloat = true;
      total += n;
    }
    return hasFloat ? makeFloat(total) : total;
  });

  registerBuiltin("min", (args, _kw, line) => {
    const items = args.length === 1 ? toIterable(args[0], line) : args;
    if (items.length === 0) throw new PyError("ValueError", "min() arg is an empty sequence", line);
    let best = items[0];
    for (let i = 1; i < items.length; i++) {
      if (compareValues(items[i], best, line) < 0) best = items[i];
    }
    return best;
  });

  registerBuiltin("max", (args, _kw, line) => {
    const items = args.length === 1 ? toIterable(args[0], line) : args;
    if (items.length === 0) throw new PyError("ValueError", "max() arg is an empty sequence", line);
    let best = items[0];
    for (let i = 1; i < items.length; i++) {
      if (compareValues(items[i], best, line) > 0) best = items[i];
    }
    return best;
  });

  registerBuiltin("abs", (args, _kw, line) => {
    const n = numVal(args[0]);
    if (n === null) throw new PyError("TypeError", "bad operand type for abs()", line);
    return isFloatObj(args[0]) ? makeFloat(Math.abs(n)) : Math.abs(n);
  });

  registerBuiltin("round", (args, _kw, line) => {
    const n = numVal(args[0]);
    if (n === null) throw new PyError("TypeError", "type doesn't define __round__", line);
    if (args.length === 1) return Math.round(n);
    const digits = numVal(args[1]) ?? 0;
    const factor = Math.pow(10, digits);
    return makeFloat(Math.round(n * factor) / factor);
  });

  registerBuiltin("pow", (args, _kw, line) => evalBinOp("**", args[0], args[1], line));
  registerBuiltin("divmod", (args, _kw, line) => {
    const a = numVal(args[0]) ?? 0;
    const b = numVal(args[1]) ?? 0;
    if (b === 0) throw new PyError("ZeroDivisionError", "integer division or modulo by zero", line);
    return { __type: "tuple", items: [Math.floor(a / b), ((a % b) + b) % b] };
  });
  registerBuiltin("any", (args, _kw, line) => toIterable(args[0], line).some(pyTruthy));
  registerBuiltin("all", (args, _kw, line) => toIterable(args[0], line).every(pyTruthy));
  registerBuiltin("chr", (args) => String.fromCharCode(numVal(args[0]) ?? 0));
  registerBuiltin("ord", (args) => String(args[0]).charCodeAt(0));
  registerBuiltin("repr", (args) => pyRepr(args[0]));
  registerBuiltin("isinstance", (args) => {
    const obj = args[0];
    const cls = args[1];
    if (typeof obj === "object" && obj !== null && obj.__type === "instance" && typeof cls === "object" && cls !== null && cls.__type === "class") {
      let cur: PyClass | null = obj.cls;
      while (cur) {
        if (cur === cls) return true;
        cur = cur.base;
      }
      return false;
    }
    return false;
  });

  // Exception constructors
  for (const excName of ["Exception", "ValueError", "TypeError", "RuntimeError", "KeyError", "IndexError"]) {
    globalScope.set(excName, {
      __type: "class",
      name: excName,
      base: null,
      methods: {
        __init__: {
          __type: "function",
          name: "__init__",
          params: [
            { name: "self", defaultExpr: null },
            { name: "message", defaultExpr: { kind: "str", value: "", line: 1 } },
          ],
          body: [
            {
              kind: "assign",
              targets: [
                {
                  kind: "attr",
                  obj: { kind: "var", name: "self", line: 1 },
                  attr: "message",
                  line: 1,
                },
              ],
              value: { kind: "var", name: "message", line: 1 },
              op: "=",
              line: 1,
            },
          ],
          closure: globalScope,
        },
      },
    });
  }

  try {
    const tokens = tokenize(code);
    const parser = new Parser(tokens);
    const ast = parser.parseProgram();
    execBlock(ast, globalScope);

    const globalsOut: Record<string, unknown> = {};
    for (const [k, v] of globalScope.vars.entries()) {
      if (v && typeof v === "object" && (v as PyBuiltin).__type === "builtin") continue;
      if (v && typeof v === "object" && (v as PyClass).__type === "class" && ["Exception", "ValueError", "TypeError", "RuntimeError", "KeyError", "IndexError"].includes(k)) {
        continue;
      }
      globalsOut[k] = pyToJs(v);
    }

    return {
      output,
      error: null,
      needsInputPrompt: null,
      steps,
      globals: globalsOut,
    };
  } catch (err) {
    if (err instanceof InputRequiredSignal) {
      return {
        output,
        error: null,
        needsInputPrompt: err.prompt,
        steps,
        globals: {},
      };
    }
    if (err instanceof PyError) {
      return {
        output,
        error: {
          type: err.pyType,
          message: err.message,
          line: err.line,
        },
        needsInputPrompt: null,
        steps,
        globals: {},
      };
    }
    return {
      output,
      error: {
        type: "RuntimeError",
        message: err instanceof Error ? err.message : String(err),
        line: 1,
      },
      needsInputPrompt: null,
      steps,
      globals: {},
    };
  }
}
