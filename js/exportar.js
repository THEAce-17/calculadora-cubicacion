/* Nota: la fuente Helvetica del PDF no tiene superíndices, por eso se usa m3 y m2. */
/* Exportación del presupuesto a PDF (jsPDF + AutoTable) y Excel (SheetJS). */
(function () {
  "use strict";

  const num = (n, d = 3) => n.toLocaleString("es-CL", { minimumFractionDigits: d, maximumFractionDigits: d });
  const clp = (n) => n.toLocaleString("es-CL", { style: "currency", currency: "CLP", maximumFractionDigits: 0 });
  const medida = (n) => n.toLocaleString("es-CL", { maximumFractionDigits: 3 });
  const hoy = () => new Date().toLocaleDateString("es-CL");

  function nombreArchivo(obra, extension) {
    const base = (obra.nombre || "obra")
      .normalize("NFD").replace(/[̀-ͯ]/g, "")
      .replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "").toLowerCase() || "obra";
    return `cubicacion-${base}.${extension}`;
  }

  // ---------- PDF ----------
  function pdf(datos) {
    if (!window.jspdf) throw new Error("jsPDF no cargó");
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: "mm", format: "letter" });
    const ancho = doc.internal.pageSize.getWidth();
    const { obra, precios, elementos, resumen, tipos } = datos;

    // Encabezado
    doc.setFillColor(28, 34, 41);
    doc.rect(0, 0, ancho, 26, "F");
    doc.setFillColor(242, 183, 5);
    doc.rect(0, 26, ancho, 1.5, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.text("Cubicación y presupuesto de obra", 14, 12);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text(`Emitido el ${hoy()}`, 14, 19);

    // Datos de la obra
    doc.setTextColor(28, 34, 41);
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text(obra.nombre || "Obra sin nombre", 14, 38);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    let y = 44;
    if (obra.direccion) { doc.text(obra.direccion, 14, y); y += 6; }
    doc.text(`Hormigón: ${clp(precios.hormigonM3)}/m3   ·   Moldaje: ${clp(precios.moldajeM2)}/m2   ·   Desperdicio: ${medida(precios.desperdicioPct)}%`, 14, y);

    // Detalle de elementos
    doc.autoTable({
      startY: y + 6,
      head: [["Código", "Tipo", "Piso", "Medidas (m)", "Cant.", "Hormigón m3", "Moldaje m2"]],
      body: elementos.map((e) => [
        e.codigo, e.tipoNombre, e.piso || "-",
        `${medida(e.largo)} × ${medida(e.ancho)} × ${medida(e.alto)}`,
        e.cantidad, num(e.volumen), num(e.moldaje),
      ]),
      styles: { fontSize: 9, cellPadding: 2 },
      headStyles: { fillColor: [28, 34, 41], textColor: [242, 183, 5] },
      alternateRowStyles: { fillColor: [245, 246, 248] },
      columnStyles: { 4: { halign: "right" }, 5: { halign: "right" }, 6: { halign: "right" } },
    });

    // Resumen por tipo
    doc.autoTable({
      startY: doc.lastAutoTable.finalY + 8,
      head: [["Tipo", "Unidades", "Hormigón m3", "Moldaje m2"]],
      body: resumen.porTipo.map((f) => [tipos[f.tipo].nombre, f.cantidad, num(f.volumen), num(f.moldaje)]),
      foot: [["Total", resumen.porTipo.reduce((s, f) => s + f.cantidad, 0), num(resumen.volumen), num(resumen.moldaje)]],
      styles: { fontSize: 9, cellPadding: 2 },
      headStyles: { fillColor: [28, 34, 41], textColor: [242, 183, 5] },
      footStyles: { fillColor: [238, 240, 242], textColor: [28, 34, 41] },
      columnStyles: { 1: { halign: "right" }, 2: { halign: "right" }, 3: { halign: "right" } },
      tableWidth: 120,
    });

    // Presupuesto
    doc.autoTable({
      startY: doc.lastAutoTable.finalY + 8,
      head: [["Presupuesto", "Cantidad", "Precio unitario", "Subtotal"]],
      body: [
        [`Hormigón (incluye ${medida(precios.desperdicioPct)}% desperdicio)`, `${num(resumen.volumenConDesperdicio)} m3`, clp(precios.hormigonM3), clp(resumen.presupuesto.hormigon)],
        ["Moldaje", `${num(resumen.moldaje)} m2`, clp(precios.moldajeM2), clp(resumen.presupuesto.moldaje)],
      ],
      foot: [["TOTAL", "", "", clp(resumen.presupuesto.total)]],
      styles: { fontSize: 10, cellPadding: 2.5 },
      headStyles: { fillColor: [28, 34, 41], textColor: [242, 183, 5] },
      footStyles: { fillColor: [242, 183, 5], textColor: [28, 34, 41], fontStyle: "bold" },
      columnStyles: { 1: { halign: "right" }, 2: { halign: "right" }, 3: { halign: "right" } },
    });

    // Nota al pie en todas las páginas
    const paginas = doc.getNumberOfPages();
    for (let i = 1; i <= paginas; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setTextColor(91, 102, 114);
      const alto = doc.internal.pageSize.getHeight();
      doc.text("Cálculo simplificado: no descuenta intersecciones ni vanos. Presupuesto solo de hormigón y moldaje.", 14, alto - 10);
      doc.text(`Página ${i} de ${paginas}`, ancho - 14, alto - 10, { align: "right" });
    }

    doc.save(nombreArchivo(obra, "pdf"));
  }

  // ---------- Excel ----------
  function excel(datos) {
    if (!window.XLSX) throw new Error("SheetJS no cargó");
    const { obra, precios, elementos, resumen, tipos } = datos;
    const libro = XLSX.utils.book_new();

    // Hoja 1: elementos (con fórmulas para que la planilla siga siendo editable)
    const filas = [
      ["Código", "Tipo", "Piso", "Largo (m)", "Ancho (m)", "Alto (m)", "Cantidad", "Hormigón m³", "Moldaje m²"],
      ...elementos.map((e) => [e.codigo, e.tipoNombre, e.piso, e.largo, e.ancho, e.alto, e.cantidad, e.volumen, e.moldaje]),
    ];
    const hojaElementos = XLSX.utils.aoa_to_sheet(filas);
    const ultima = filas.length;
    XLSX.utils.sheet_add_aoa(hojaElementos, [[
      "TOTAL", "", "", "", "", "", { f: `SUM(G2:G${ultima})` }, { f: `SUM(H2:H${ultima})` }, { f: `SUM(I2:I${ultima})` },
    ]], { origin: `A${ultima + 1}` });
    hojaElementos["!cols"] = [{ wch: 16 }, { wch: 12 }, { wch: 14 }, { wch: 10 }, { wch: 10 }, { wch: 10 }, { wch: 10 }, { wch: 13 }, { wch: 13 }];
    XLSX.utils.book_append_sheet(libro, hojaElementos, "Elementos");

    // Hoja 2: resumen y presupuesto
    const hojaResumen = XLSX.utils.aoa_to_sheet([
      ["Obra", obra.nombre || ""],
      ["Dirección", obra.direccion || ""],
      ["Fecha", hoy()],
      [],
      ["Tipo", "Unidades", "Hormigón m³", "Moldaje m²"],
      ...resumen.porTipo.map((f) => [tipos[f.tipo].nombre, f.cantidad, f.volumen, f.moldaje]),
      ["Total", resumen.porTipo.reduce((s, f) => s + f.cantidad, 0), resumen.volumen, resumen.moldaje],
      [],
      ["Presupuesto", "Cantidad", "Precio unitario (CLP)", "Subtotal (CLP)"],
      [`Hormigón (+${precios.desperdicioPct}% desperdicio)`, resumen.volumenConDesperdicio, precios.hormigonM3, resumen.presupuesto.hormigon],
      ["Moldaje (m²)", resumen.moldaje, precios.moldajeM2, resumen.presupuesto.moldaje],
      ["TOTAL", "", "", resumen.presupuesto.total],
    ]);
    hojaResumen["!cols"] = [{ wch: 30 }, { wch: 14 }, { wch: 20 }, { wch: 16 }];
    XLSX.utils.book_append_sheet(libro, hojaResumen, "Resumen");

    XLSX.writeFile(libro, nombreArchivo(obra, "xlsx"));
  }

  window.Exportar = { pdf, excel };
})();
