// pg-boss è un modulo ESM: Node lo carica da solo, Jest 29 no. Nei test lo carica Node.
module.exports = process.getBuiltinModule("node:module").createRequire(__filename)("pg-boss");
