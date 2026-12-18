const assert = require('assert');
const fs = require('fs');
const path = require('path');
const convert = require('xml-js');
const protobuf = require('protobufjs');

// Charger la définition Protobuf depuis employee.proto
const protoPath = path.join(__dirname, 'employee.proto');
const root = protobuf.loadSync(protoPath);
const EmployeeList = root.lookupType('Employees');

// Construire la liste d'employés en mémoire
const employees = [
  { id: 1, name: 'Ali', salary: 9000 },
  { id: 2, name: 'Kamal', salary: 22000 },
  { id: 3, name: 'Amal', salary: 23000 },
];

// Objet racine compatible avec le message "Employees"
const jsonObject = { employee: employees };

// ---------- JSON ----------

console.time('JSON encode');
const jsonData = JSON.stringify(jsonObject);
console.timeEnd('JSON encode');

console.time('JSON decode');
const jsonDecoded = JSON.parse(jsonData);
console.timeEnd('JSON decode');

// ---------- XML ----------

const xmlOptions = {
  compact: true,
  ignoreComment: true,
  spaces: 0,
};

console.time('XML encode');
const xmlData = '<root>\n' + convert.json2xml(jsonObject, xmlOptions) + '\n</root>';
console.timeEnd('XML encode');

console.time('XML decode');
const xmlJson = convert.xml2json(xmlData, { compact: true });
const xmlDecoded = JSON.parse(xmlJson);
console.timeEnd('XML decode');

// ---------- Protobuf ----------

// Vérification de conformité avec le schéma Protobuf
const errMsg = EmployeeList.verify(jsonObject);
if (errMsg) {
  throw new Error(errMsg);
}

console.time('Protobuf encode');
const message = EmployeeList.create(jsonObject);
const buffer = EmployeeList.encode(message).finish();
console.timeEnd('Protobuf encode');

console.time('Protobuf decode');
const decodedMessage = EmployeeList.decode(buffer);
const protoDecoded = EmployeeList.toObject(decodedMessage);
console.timeEnd('Protobuf decode');

// ---------- Écriture des fichiers ----------

const jsonFile = path.join(__dirname, 'data.json');
const xmlFile = path.join(__dirname, 'data.xml');
const protoFile = path.join(__dirname, 'data.proto');

fs.writeFileSync(jsonFile, jsonData);
fs.writeFileSync(xmlFile, xmlData);
fs.writeFileSync(protoFile, buffer);

// ---------- Mesure des tailles ----------

const jsonFileSize = fs.statSync(jsonFile).size;
const xmlFileSize = fs.statSync(xmlFile).size;
const protoFileSize = fs.statSync(protoFile).size;

console.log('\n--- Tailles des fichiers ---');
console.log(`Taille de 'data.json' : ${jsonFileSize} octets`);
console.log(`Taille de 'data.xml'  : ${xmlFileSize} octets`);
console.log(`Taille de 'data.proto': ${protoFileSize} octets`);

// ---------- Vérification de symétrie (relecture depuis data.proto) ----------

const fileBuffer = fs.readFileSync(protoFile);
const fileDecoded = EmployeeList.toObject(EmployeeList.decode(fileBuffer));

assert.deepStrictEqual(jsonDecoded, jsonObject);
assert.deepStrictEqual(protoDecoded, jsonObject);
assert.deepStrictEqual(fileDecoded, jsonObject);
assert.ok(Array.isArray(xmlDecoded.root.employee) && xmlDecoded.root.employee.length === employees.length);

console.log('\n--- Vérification du décodage ---');
console.log('Décodage JSON, XML et Protobuf (y compris depuis data.proto) validé avec succès.');
console.log('Objet décodé depuis data.proto :', JSON.stringify(fileDecoded));
