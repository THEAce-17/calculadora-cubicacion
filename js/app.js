/* Interfaz de la calculadora: estado, formularios, tablas y guardado local. */
(function () {
  "use strict";

  const { TIPOS, calcularVolumen, calcularMoldaje, resumir } = window.Calculos;
  const CLAVE_GUARDADO = "calculadora-cubicacion:v1";

  const ICONOS = {
    losa: '<path d="M3 13h26v5H3z"/>',
    muro: '<path d="M11 4h8v24h-8z"/>',
    pilar: '<path d="M12 3h8v26h-8z"/><path d="M12 3l3-2h8l-3 2M20 3l3-2v26l-3 2" fill="none"/>',
    viga: '<path d="M3 9h26v8H3z"/><path d="M5 17v10M27 17v10" fill="none"/>',
    fundacion: '<path d="M4 20h24v8H4z"/><path d="M13 20V6h6v14"/>',
  };

  const EJEMPLO = {
    obra: { nombre: "Casa demo 2 pisos", direccion: "Temuco, Araucanía", precioH: 115000, precioM: 12000, desperdicio: 5 },
    elementos: [
      ["fundacion", "F-1", "Fundaciones", 1.2, 1.2, 0.6, 8],
      ["pilar", "P-1", "Piso 1", 0.3, 0.3, 2.5, 8],
      ["muro", "M-1 eje A", "Piso 1", 8, 0.2, 2.4, 2],
      ["muro", "M-2 eje 1", "Piso 1", 6, 0.2, 2.4, 2],
      ["viga", "V-1", "Piso 1", 4, 0.2, 0.5, 6],
      ["losa", "L-1", "Piso 1", 8, 6, 0.15, 1],
    ],
  };

  // ---------- Estado ----------
  let estado = cargar() || estadoVacio();
  let editandoId = null;

  function estadoVacio() {
    return { obra: { nombre: "", direccion: "", precioH: "", precioM: "", desperdicio: 5 }, elementos: [] };
  }

  function cargar() {
    try {
      const datos = JSON.parse(localStorage.getItem(CLAVE_GUARDADO));
      if (datos && Array.isArray(datos.elementos)) return datos;
    } catch (_) { /* almacenamiento no disponible */ }
    return null;
  }

  function guardar() {
    try { localStorage.setItem(CLAVE_GUARDADO, JSON.stringify(estado)); } catch (_) { /* sin almacenamiento */ }
  }

  const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  // ---------- Formato ----------
  const fmtNum = (n, d = 3) => n.toLocaleString("es-CL", { minimumFractionDigits: d, maximumFractionDigits: d });
  const fmtMedida = (n) => n.toLocaleString("es-CL", { maximumFractionDigits: 3 });
  const fmtCLP = (n) => n.toLocaleString("es-CL", { style: "currency", currency: "CLP", maximumFractionDigits: 0 });
  const escapar = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // ---------- Referencias ----------
  const $ = (id) => document.getElementById(id);
  const campoObra = {
    nombre: $("obra-nombre"), direccion: $("obra-direccion"),
    precioH: $("obra-precio-h"), precioM: $("obra-precio-m"), desperdicio: $("obra-desperdicio"),
  };
  const campoEl = {
    codigo: $("el-codigo"), piso: $("el-piso"), largo: $("el-largo"),
    ancho: $("el-ancho"), alto: $("el-alto"), cantidad: $("el-cantidad"),
  };

  // ---------- Tipos ----------
  function dibujarTipos() {
    $("tipos").innerHTML = Object.entries(TIPOS).map(([clave, t], i) => `
      <label class="tipo">
        <input type="radio" name="tipo" value="${clave}" ${i === 0 ? "checked" : ""}>
        <span><svg viewBox="0 0 32 32" aria-hidden="true">${ICONOS[clave]}</svg>${t.nombre}</span>
      </label>`).join("");

    $("filtro-tipo").insertAdjacentHTML("beforeend",
      Object.entries(TIPOS).map(([clave, t]) => `<option value="${clave}">${t.nombre}</option>`).join(""));
  }

  const tipoSeleccionado = () => document.querySelector('input[name="tipo"]:checked').value;

  function seleccionarTipo(tipo) {
    document.querySelector(`input[name="tipo"][value="${tipo}"]`).checked = true;
    actualizarEtiquetas();
  }

  function actualizarEtiquetas() {
    const t = TIPOS[tipoSeleccionado()];
    [$("lbl-largo").textContent, $("lbl-ancho").textContent, $("lbl-alto").textContent] = t.medidas;
    vistaPrevia();
  }

  // ---------- Formulario de elemento ----------
  function leerElemento() {
    const n = (c) => (c.value.trim() === "" ? NaN : Number(c.value.replace(",", ".")));
    return {
      tipo: tipoSeleccionado(),
      codigo: campoEl.codigo.value.trim(),
      piso: campoEl.piso.value.trim(),
      largo: n(campoEl.largo),
      ancho: n(campoEl.ancho),
      alto: n(campoEl.alto),
      cantidad: n(campoEl.cantidad),
    };
  }

  function errorElemento(el) {
    const medidas = TIPOS[el.tipo].medidas;
    if (!el.codigo) return ["codigo", "Escribe un código para el elemento (ej: M-1)."];
    const pares = [["largo", medidas[0]], ["ancho", medidas[1]], ["alto", medidas[2]]];
    for (const [campo, nombre] of pares) {
      if (!(el[campo] > 0)) return [campo, `${nombre} debe ser mayor que 0.`];
      if (el[campo] > 1000) return [campo, `${nombre} parece demasiado grande (máx. 1000 m).`];
    }
    if (!Number.isInteger(el.cantidad) || el.cantidad < 1) return ["cantidad", "La cantidad debe ser un entero mayor o igual a 1."];
    return null;
  }

  function vistaPrevia() {
    const el = leerElemento();
    $("prev-nota").textContent = "Moldaje considerado: " + TIPOS[el.tipo].moldaje + ".";
    try {
      $("prev-vol").textContent = fmtNum(calcularVolumen(el.tipo, el.largo, el.ancho, el.alto, el.cantidad)) + " m³";
      $("prev-mol").textContent = fmtNum(calcularMoldaje(el.tipo, el.largo, el.ancho, el.alto, el.cantidad)) + " m²";
    } catch (_) {
      $("prev-vol").textContent = "—";
      $("prev-mol").textContent = "—";
    }
  }

  function limpiarFormulario() {
    editandoId = null;
    Object.values(campoEl).forEach((c) => { c.value = ""; c.classList.remove("invalido"); });
    campoEl.cantidad.value = 1;
    $("error-form").hidden = true;
    $("titulo-form").textContent = "Agregar elemento";
    $("btn-guardar").textContent = "Agregar a la obra";
    $("btn-cancelar").hidden = true;
    vistaPrevia();
  }

  function enviarElemento(evento) {
    evento.preventDefault();
    Object.values(campoEl).forEach((c) => c.classList.remove("invalido"));
    const el = leerElemento();
    const error = errorElemento(el);
    if (error) {
      const [campo, mensaje] = error;
      campoEl[campo].classList.add("invalido");
      campoEl[campo].focus();
      $("error-form").textContent = mensaje;
      $("error-form").hidden = false;
      return;
    }

    if (editandoId) {
      const i = estado.elementos.findIndex((e) => e.id === editandoId);
      estado.elementos[i] = { ...el, id: editandoId };
      avisar(`${el.codigo} actualizado`);
    } else {
      estado.elementos.push({ ...el, id: nuevoId() });
      avisar(`${el.codigo} agregado`);
    }
    guardar();
    limpiarFormulario();
    renderizar();
    campoEl.codigo.focus();
  }

  function editar(id) {
    const el = estado.elementos.find((e) => e.id === id);
    if (!el) return;
    editandoId = id;
    seleccionarTipo(el.tipo);
    for (const clave of Object.keys(campoEl)) campoEl[clave].value = el[clave];
    $("titulo-form").textContent = `Editando ${el.codigo}`;
    $("btn-guardar").textContent = "Guardar cambios";
    $("btn-cancelar").hidden = false;
    vistaPrevia();
    renderizar();
    $("form-elemento").scrollIntoView({ behavior: "smooth", block: "start" });
    campoEl.largo.focus({ preventScroll: true });
  }

  function duplicar(id) {
    const el = estado.elementos.find((e) => e.id === id);
    if (!el) return;
    const copia = { ...el, id: nuevoId(), codigo: el.codigo + " (copia)" };
    estado.elementos.splice(estado.elementos.indexOf(el) + 1, 0, copia);
    guardar();
    renderizar();
    avisar(`${el.codigo} duplicado`);
  }

  function borrar(id) {
    const el = estado.elementos.find((e) => e.id === id);
    if (!el || !confirm(`¿Eliminar el elemento ${el.codigo}?`)) return;
    estado.elementos = estado.elementos.filter((e) => e.id !== id);
    if (editandoId === id) limpiarFormulario();
    guardar();
    renderizar();
    avisar(`${el.codigo} eliminado`);
  }

  // ---------- Obra ----------
  function pintarObra() {
    for (const [clave, campo] of Object.entries(campoObra)) campo.value = estado.obra[clave] ?? "";
  }

  function leerObra() {
    for (const [clave, campo] of Object.entries(campoObra)) estado.obra[clave] = campo.value;
    guardar();
    renderizarResumen();
  }

  const precios = () => ({
    hormigonM3: Math.max(0, Number(estado.obra.precioH) || 0),
    moldajeM2: Math.max(0, Number(estado.obra.precioM) || 0),
    desperdicioPct: Math.min(100, Math.max(0, Number(estado.obra.desperdicio) || 0)),
  });

  // ---------- Render ----------
  function renderizar() {
    renderizarTabla();
    renderizarResumen();
  }

  function renderizarTabla() {
    const filtro = $("filtro-tipo").value;
    const lista = estado.elementos.filter((e) => !filtro || e.tipo === filtro);
    $("contador").textContent = estado.elementos.length;
    $("vacio").hidden = estado.elementos.length > 0;
    $("tabla-elementos").hidden = estado.elementos.length === 0;

    $("tabla-elementos").querySelector("tbody").innerHTML = lista.map((e) => `
      <tr class="${e.id === editandoId ? "editando" : ""}">
        <td><strong>${escapar(e.codigo)}</strong></td>
        <td><span class="etiqueta">${TIPOS[e.tipo].nombre}</span></td>
        <td>${escapar(e.piso || "—")}</td>
        <td class="medidas" title="${TIPOS[e.tipo].medidas.join(" × ")}">${fmtMedida(e.largo)} × ${fmtMedida(e.ancho)} × ${fmtMedida(e.alto)}</td>
        <td class="num">${e.cantidad}</td>
        <td class="num">${fmtNum(calcularVolumen(e.tipo, e.largo, e.ancho, e.alto, e.cantidad))}</td>
        <td class="num">${fmtNum(calcularMoldaje(e.tipo, e.largo, e.ancho, e.alto, e.cantidad))}</td>
        <td class="acciones">
          <button type="button" class="btn-icono" data-accion="editar" data-id="${e.id}">Editar</button>
          <button type="button" class="btn-icono" data-accion="duplicar" data-id="${e.id}">Duplicar</button>
          <button type="button" class="btn-icono btn-icono--borrar" data-accion="borrar" data-id="${e.id}">Eliminar</button>
        </td>
      </tr>`).join("");
  }

  function renderizarResumen() {
    const p = precios();
    const r = resumir(estado.elementos, p);
    $("r-vol").textContent = fmtNum(r.volumen) + " m³";
    $("r-vol-desp").textContent = `con ${fmtMedida(p.desperdicioPct)}% desperdicio: ${fmtNum(r.volumenConDesperdicio)} m³`;
    $("r-mol").textContent = fmtNum(r.moldaje) + " m²";
    $("r-costo-h").textContent = fmtCLP(r.presupuesto.hormigon);
    $("r-costo-m").textContent = fmtCLP(r.presupuesto.moldaje);
    $("r-total").textContent = fmtCLP(r.presupuesto.total);
    $("r-precio-h").textContent = p.hormigonM3 ? `${fmtCLP(p.hormigonM3)} por m³` : "ingresa el precio por m³";
    $("r-precio-m").textContent = p.moldajeM2 ? `${fmtCLP(p.moldajeM2)} por m²` : "ingresa el precio por m²";

    const cuerpo = r.porTipo.map((f) => `
      <tr><td>${TIPOS[f.tipo].nombre}</td><td class="num">${f.cantidad}</td>
      <td class="num">${fmtNum(f.volumen)}</td><td class="num">${fmtNum(f.moldaje)}</td><td>${TIPOS[f.tipo].moldaje}</td></tr>`).join("");
    const tabla = $("tabla-resumen");
    tabla.querySelector("tbody").innerHTML = cuerpo ||
      '<tr><td colspan="5" class="vacio">Sin elementos todavía.</td></tr>';
    tabla.querySelector("tfoot")?.remove();
    if (r.porTipo.length) {
      tabla.insertAdjacentHTML("beforeend", `<tfoot><tr><td>Total</td>
        <td class="num">${r.porTipo.reduce((s, f) => s + f.cantidad, 0)}</td>
        <td class="num">${fmtNum(r.volumen)}</td><td class="num">${fmtNum(r.moldaje)}</td><td></td></tr></tfoot>`);
    }
  }

  // ---------- Avisos ----------
  let temporizador;
  function avisar(texto) {
    const aviso = $("aviso");
    aviso.textContent = texto;
    aviso.classList.add("visible");
    clearTimeout(temporizador);
    temporizador = setTimeout(() => aviso.classList.remove("visible"), 2200);
  }

  // ---------- Acciones generales ----------
  function cargarEjemplo() {
    if (estado.elementos.length && !confirm("Esto reemplaza la obra actual por el ejemplo. ¿Continuar?")) return;
    estado = {
      obra: { ...EJEMPLO.obra },
      elementos: EJEMPLO.elementos.map(([tipo, codigo, piso, largo, ancho, alto, cantidad]) =>
        ({ id: nuevoId(), tipo, codigo, piso, largo, ancho, alto, cantidad })),
    };
    guardar(); pintarObra(); limpiarFormulario(); renderizar();
    avisar("Obra de ejemplo cargada");
  }

  function nuevaObra() {
    if ((estado.elementos.length || estado.obra.nombre) && !confirm("¿Empezar una obra nueva? Se borrarán los datos actuales.")) return;
    estado = estadoVacio();
    guardar(); pintarObra(); limpiarFormulario(); renderizar();
    avisar("Obra nueva");
  }

  function datosParaExportar() {
    const p = precios();
    return {
      obra: estado.obra,
      precios: p,
      elementos: estado.elementos.map((e) => ({
        ...e,
        tipoNombre: TIPOS[e.tipo].nombre,
        volumen: calcularVolumen(e.tipo, e.largo, e.ancho, e.alto, e.cantidad),
        moldaje: calcularMoldaje(e.tipo, e.largo, e.ancho, e.alto, e.cantidad),
      })),
      resumen: resumir(estado.elementos, p),
      tipos: TIPOS,
    };
  }

  function exportar(formato) {
    if (!estado.elementos.length) { avisar("Agrega al menos un elemento antes de exportar"); return; }
    try {
      if (formato === "pdf") window.Exportar.pdf(datosParaExportar());
      else window.Exportar.excel(datosParaExportar());
      avisar(formato === "pdf" ? "PDF descargado" : "Excel descargado");
    } catch (err) {
      console.error(err);
      avisar("No se pudo exportar. Revisa tu conexión a internet e inténtalo de nuevo.");
    }
  }

  // ---------- Eventos ----------
  function iniciar() {
    dibujarTipos();
    pintarObra();
    actualizarEtiquetas();
    renderizar();

    $("tipos").addEventListener("change", actualizarEtiquetas);
    $("form-elemento").addEventListener("input", vistaPrevia);
    $("form-elemento").addEventListener("submit", enviarElemento);
    $("btn-cancelar").addEventListener("click", () => { limpiarFormulario(); renderizar(); });
    $("form-obra").addEventListener("input", leerObra);
    $("form-obra").addEventListener("submit", (e) => e.preventDefault());
    $("filtro-tipo").addEventListener("change", renderizarTabla);
    $("btn-ejemplo").addEventListener("click", cargarEjemplo);
    $("btn-limpiar").addEventListener("click", nuevaObra);
    $("btn-pdf").addEventListener("click", () => exportar("pdf"));
    $("btn-excel").addEventListener("click", () => exportar("excel"));

    $("tabla-elementos").addEventListener("click", (e) => {
      const boton = e.target.closest("button[data-accion]");
      if (!boton) return;
      const { accion, id } = boton.dataset;
      if (accion === "editar") editar(id);
      else if (accion === "duplicar") duplicar(id);
      else if (accion === "borrar") borrar(id);
    });
  }

  iniciar();
})();
