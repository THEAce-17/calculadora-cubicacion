// Ejecutar con: node --test
const test = require("node:test");
const assert = require("node:assert/strict");
const { calcularVolumen, calcularMoldaje, resumir } = require("../js/calculos.js");

test("losa 5 x 4 m, espesor 15 cm", () => {
  assert.equal(calcularVolumen("losa", 5, 4, 0.15), 3);
  assert.equal(calcularMoldaje("losa", 5, 4, 0.15), 22.7); // fondo 20 + bordes 2.7
});

test("muro 6 m x 20 cm x 2.4 m", () => {
  assert.equal(calcularVolumen("muro", 6, 0.2, 2.4), 2.88);
  assert.equal(calcularMoldaje("muro", 6, 0.2, 2.4), 29.76); // 2 caras 28.8 + cabezas 0.96
});

test("4 pilares de 30 x 30 cm y 2.5 m", () => {
  assert.equal(calcularVolumen("pilar", 0.3, 0.3, 2.5, 4), 0.9);
  assert.equal(calcularMoldaje("pilar", 0.3, 0.3, 2.5, 4), 12);
});

test("viga luz 4 m, base 20 cm, peralte 50 cm", () => {
  assert.equal(calcularVolumen("viga", 4, 0.2, 0.5), 0.4);
  assert.equal(calcularMoldaje("viga", 4, 0.2, 0.5), 4.8);
});

test("fundación 1.2 x 1.2 x 0.6 m", () => {
  assert.equal(calcularVolumen("fundacion", 1.2, 1.2, 0.6), 0.864);
  assert.equal(calcularMoldaje("fundacion", 1.2, 1.2, 0.6), 2.88);
});

test("rechaza tipo, medidas y cantidad inválidas", () => {
  assert.throws(() => calcularVolumen("escalera", 1, 1, 1));
  assert.throws(() => calcularMoldaje("losa", 0, 4, 0.15));
  assert.throws(() => calcularVolumen("muro", 6, -0.2, 2.4));
  assert.throws(() => calcularVolumen("pilar", 1, 1, 1, 0));
  assert.throws(() => calcularVolumen("pilar", 1, 1, 1, 1.5));
});

test("resumen y presupuesto (mismo resultado que la API)", () => {
  const r = resumir(
    [
      { tipo: "losa", largo: 5, ancho: 4, alto: 0.15, cantidad: 1 },
      { tipo: "muro", largo: 6, ancho: 0.2, alto: 2.4, cantidad: 1 },
    ],
    { hormigonM3: 100000, moldajeM2: 10000, desperdicioPct: 10 }
  );
  assert.equal(r.volumen, 5.88);
  assert.equal(r.volumenConDesperdicio, 6.468);
  assert.equal(r.moldaje, 52.46);
  assert.deepEqual(r.presupuesto, { hormigon: 646800, moldaje: 524600, total: 1171400 });
  assert.equal(r.porTipo.length, 2);
});

test("obra demo completa coincide con la API", () => {
  const demo = [
    ["fundacion", 1.2, 1.2, 0.6, 8], ["pilar", 0.3, 0.3, 2.5, 8], ["muro", 8, 0.2, 2.4, 2],
    ["muro", 6, 0.2, 2.4, 2], ["viga", 4, 0.2, 0.5, 6], ["losa", 8, 6, 0.15, 1],
  ].map(([tipo, largo, ancho, alto, cantidad]) => ({ tipo, largo, ancho, alto, cantidad }));
  const r = resumir(demo, { hormigonM3: 115000, moldajeM2: 12000, desperdicioPct: 5 });
  assert.equal(r.volumen, 31.752);
  assert.equal(r.moldaje, 266.28);
  assert.equal(r.presupuesto.total, 7029460);
});

test("resumen vacío da ceros", () => {
  const r = resumir([], {});
  assert.equal(r.volumen, 0);
  assert.equal(r.presupuesto.total, 0);
});
