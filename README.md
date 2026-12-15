# Calculadora de Cubicación y Moldajes

[![Tests](https://github.com/THEAce-17/calculadora-cubicacion/actions/workflows/tests.yml/badge.svg)](https://github.com/THEAce-17/calculadora-cubicacion/actions/workflows/tests.yml)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)
![Licencia](https://img.shields.io/badge/licencia-MIT-green)

**[Abrir la calculadora en línea](https://theace-17.github.io/calculadora-cubicacion/)**

Aplicación web para **cubicar el hormigón** de una obra, calcular la **superficie de moldaje** y obtener el **presupuesto**, con exportación a **PDF** y **Excel**. Funciona en el navegador, sin instalar nada y sin servidor.

La hice a partir de mi experiencia como maestro y supervisor de moldajes: es la cubicación que se hace en terreno con lápiz y planilla, pero rápida, ordenada y lista para entregar.

![Captura de la calculadora](docs/captura.png)

## Funcionalidades

- **5 tipos de elemento**: losa, muro, pilar, viga y fundación. Las etiquetas de las medidas cambian según el tipo (espesor, peralte, luz…).
- **Vista previa en vivo** del volumen y del moldaje mientras escribes.
- **Tabla de elementos** con edición, duplicado, eliminación y filtro por tipo.
- **Resumen por tipo** y **presupuesto en CLP** con porcentaje de desperdicio de hormigón.
- **Exportar a PDF**: informe con encabezado, detalle, resumen y presupuesto.
- **Exportar a Excel**: dos hojas (elementos y resumen), con fórmulas de totales.
- **Guardado automático** en el navegador: si cierras la página, la obra sigue ahí.
- **Validaciones** de medidas y cantidades con mensajes claros.
- **Diseño adaptable**: se usa igual en el computador y en el celular en terreno.
- **Tests automáticos** de las fórmulas con `node --test` y GitHub Actions.

## Cómo se calcula

Medidas en **metros**. Mismas fórmulas que mi [API REST de cubicación](https://github.com/THEAce-17/api-cubicacion-moldajes) (los tests comprueban que ambas dan el mismo resultado).

| Tipo | Medida 1 | Medida 2 | Medida 3 | Moldaje considerado |
|------|----------|----------|----------|---------------------|
| Losa | largo | ancho | espesor | fondo + bordes |
| Muro | largo | espesor | altura | 2 caras + 2 cabezas |
| Pilar | lado A | lado B | altura | 4 caras |
| Viga | luz | base | peralte | fondo + 2 costados |
| Fundación | largo | ancho | altura | perímetro (fondo = terreno) |

> Cálculo simplificado: no descuenta intersecciones entre elementos ni vanos. El presupuesto incluye solo hormigón y moldaje.

## Tecnologías

| Uso | Herramienta |
|-----|-------------|
| Interfaz | HTML5, CSS3 (Grid, variables, media queries) y JavaScript sin frameworks |
| PDF | [jsPDF](https://github.com/parallax/jsPDF) + jsPDF-AutoTable |
| Excel | [SheetJS](https://sheetjs.com/) |
| Tests | Test runner integrado de Node.js (`node:test`) |
| CI / publicación | GitHub Actions + GitHub Pages |

## Uso local

**Windows (doble clic):**

- `abrir.bat`: abre la calculadora en tu navegador.
- `ejecutar_tests.bat`: corre los tests (requiere [Node.js](https://nodejs.org/)).
- `subir_a_github.bat`: publica los cambios en GitHub.

**Cualquier sistema:**

```bash
git clone https://github.com/THEAce-17/calculadora-cubicacion.git
cd calculadora-cubicacion
# Abre index.html en el navegador
npm test   # tests de las fórmulas
```

> La exportación a PDF y Excel carga sus librerías desde internet (CDN).

## Estructura

```
calculadora-cubicacion/
├── index.html
├── css/estilos.css
├── js/
│   ├── calculos.js     # Fórmulas puras (se usan en el navegador y en los tests)
│   ├── app.js          # Interfaz: estado, formularios, tablas y guardado local
│   └── exportar.js     # Exportación a PDF y Excel
├── tests/calculos.test.js
├── docs/captura.png
└── *.bat               # Atajos para Windows
```

## Próximas mejoras

- [ ] Pilares circulares y losas con vanos
- [ ] Cuantía de acero (kg) por elemento
- [ ] Varias obras guardadas a la vez
- [ ] Conectar con la API para guardar obras en la nube

## Autor

**Jairo Contreras**: estudiante de Analista Programador (INACAP Temuco), con experiencia como maestro y supervisor de moldajes en edificación.

GitHub: [@THEAce-17](https://github.com/THEAce-17)

## Licencia

MIT. Ver [LICENSE](LICENSE).
