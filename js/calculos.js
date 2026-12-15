/**
 * Calculos de cubicacion de hormigon y superficie de moldaje.
 * Mismas formulas que la API (github.com/THEAce-17/api-cubicacion-moldajes).
 *
 * Medidas en metros. Volumen en m3 y moldaje en m2, redondeados a 3 decimales.
 *
 *  Tipo       | largo  | ancho   | alto    | Moldaje considerado
 *  losa       | largo  | ancho   | espesor | fondo + bordes
 *  muro       | largo  | espesor | altura  | 2 caras + 2 cabezas
 *  pilar      | lado A | lado B  | altura  | 4 caras
 *  viga       | luz    | base    | peralte | fondo + 2 costados
 *  fundacion  | largo  | ancho   | altura  | perimetro (fondo = terreno)
 */
(function (raiz) {
  "use strict";

  const TIPOS = {
    losa:      { nombre: "Losa",      medidas: ["Largo", "Ancho", "Espesor"], moldaje: "Fondo + bordes" },
    muro:      { nombre: "Muro",      medidas: ["Largo", "Espesor", "Altura"], moldaje: "2 caras + 2 cabezas" },
    pilar:     { nombre: "Pilar",     medidas: ["Lado A", "Lado B", "Altura"], moldaje: "4 caras" },
    viga:      { nombre: "Viga",      medidas: ["Luz", "Base", "Peralte"], moldaje: "Fondo + 2 costados" },
    fundacion: { nombre: "Fundación", medidas: ["Largo", "Ancho", "Altura"], moldaje: "Perímetro (fondo es terreno)" },
  };

  function redondear(valor, decimales = 3) {
    const factor = 10 ** decimales;
    return Math.round((valor + Number.EPSILON) * factor) / factor;
  }

  function validar(tipo, largo, ancho, alto, cantidad) {
    if (!TIPOS[tipo]) {
      throw new Error(`Tipo "${tipo}" no válido. Opciones: ${Object.keys(TIPOS).join(", ")}`);
    }
    const medidas = { largo, ancho, alto };
    for (const [nombre, valor] of Object.entries(medidas)) {
      if (typeof valor !== "number" || !Number.isFinite(valor) || valor <= 0) {
        throw new Error(`La medida "${nombre}" debe ser un número mayor que 0`);
      }
    }
    if (!Number.isInteger(cantidad) || cantidad < 1) {
      throw new Error("La cantidad debe ser un entero mayor o igual a 1");
    }
  }

  function calcularVolumen(tipo, largo, ancho, alto, cantidad = 1) {
    validar(tipo, largo, ancho, alto, cantidad);
    return redondear(largo * ancho * alto * cantidad);
  }

  function calcularMoldaje(tipo, largo, ancho, alto, cantidad = 1) {
    validar(tipo, largo, ancho, alto, cantidad);
    const l = largo, a = ancho, h = alto;
    let superficie;
    switch (tipo) {
      case "losa":  superficie = l * a + 2 * (l + a) * h; break;
      case "muro":  superficie = 2 * l * h + 2 * a * h; break;
      case "pilar": superficie = 2 * (l + a) * h; break;
      case "viga":  superficie = l * a + 2 * l * h; break;
      default:      superficie = 2 * (l + a) * h; // fundacion
    }
    return redondear(superficie * cantidad);
  }

  /**
   * Resume una lista de elementos: totales por tipo, desperdicio y presupuesto en CLP.
   * @param {Array} elementos [{tipo, largo, ancho, alto, cantidad}]
   * @param {Object} precios {hormigonM3, moldajeM2, desperdicioPct}
   */
  function resumir(elementos, precios = {}) {
    const hormigonM3 = Number(precios.hormigonM3) || 0;
    const moldajeM2 = Number(precios.moldajeM2) || 0;
    const desperdicioPct = Number(precios.desperdicioPct) || 0;

    const porTipo = {};
    let volumen = 0;
    let moldaje = 0;

    for (const el of elementos) {
      const v = calcularVolumen(el.tipo, el.largo, el.ancho, el.alto, el.cantidad);
      const m = calcularMoldaje(el.tipo, el.largo, el.ancho, el.alto, el.cantidad);
      const fila = porTipo[el.tipo] || (porTipo[el.tipo] = { tipo: el.tipo, cantidad: 0, volumen: 0, moldaje: 0 });
      fila.cantidad += el.cantidad;
      fila.volumen = redondear(fila.volumen + v);
      fila.moldaje = redondear(fila.moldaje + m);
      volumen = redondear(volumen + v);
      moldaje = redondear(moldaje + m);
    }

    const volumenConDesperdicio = redondear(volumen * (1 + desperdicioPct / 100));
    const costoHormigon = Math.round(volumenConDesperdicio * hormigonM3);
    const costoMoldaje = Math.round(moldaje * moldajeM2);

    return {
      porTipo: Object.keys(TIPOS).filter((t) => porTipo[t]).map((t) => porTipo[t]),
      volumen,
      volumenConDesperdicio,
      moldaje,
      presupuesto: { hormigon: costoHormigon, moldaje: costoMoldaje, total: costoHormigon + costoMoldaje },
    };
  }

  const api = { TIPOS, calcularVolumen, calcularMoldaje, resumir, redondear };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api; // Node (tests)
  } else {
    raiz.Calculos = api; // Navegador
  }
})(this);
