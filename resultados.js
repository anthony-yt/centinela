// Convierte los resultados por celda a la grilla de una detección de Centinela.
function validarResultados(datos, regiones, horizonte) {
  if (datos?.version !== 1 || !['ejemplo', 'modelo'].includes(datos.origen)) {
    throw new Error('Se espera la versión 1 y un origen «ejemplo» o «modelo».');
  }

  const region = regiones.find(r => r.id === datos.zona);
  if (!region) throw new Error('La zona del archivo no existe en Centinela.');

  const { ancho, alto, celda_km } = datos.grilla ?? {};
  if (ancho !== region.W || alto !== region.H || celda_km !== region.celdaKm) {
    throw new Error('La grilla no coincide con la zona del archivo.');
  }

  const pasada = region.pasadas.findIndex(p =>
    datos.deteccion_utc === `${p.fecha}T${p.hora.slice(0, 2)}:${p.hora.slice(2)}:00Z` &&
    p.focos.some(f => f.dentro));
  if (pasada === -1) throw new Error('La detección UTC no corresponde a una detección disponible en esa zona.');

  const { celdas } = datos;
  if (!Array.isArray(celdas) || celdas.length > ancho * alto) {
    throw new Error('La lista de celdas debe caber en la grilla.');
  }

  const probabilidades = new Float64Array(ancho * alto);
  const llegadas = new Int16Array(ancho * alto).fill(-1);
  const ocupadas = new Uint8Array(ancho * alto);
  for (const celda of celdas) {
    const { x, y, probabilidad, llegada_min } = celda ?? {};
    if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || x >= ancho || y < 0 || y >= alto) {
      throw new Error('Hay una celda fuera de la grilla.');
    }

    const indice = y * ancho + x;
    if (ocupadas[indice]) throw new Error(`La celda (${x}, ${y}) está repetida.`);
    if (!Number.isFinite(probabilidad) || probabilidad < 0 || probabilidad > 1) {
      throw new Error(`La probabilidad en (${x}, ${y}) debe estar entre 0 y 1.`);
    }
    const llegadaValida = probabilidad === 0 ? llegada_min === null :
      Number.isInteger(llegada_min) && llegada_min >= 0 && llegada_min <= horizonte;
    if (!llegadaValida) throw new Error(`Tiempo de llegada inválido en (${x}, ${y}).`);

    ocupadas[indice] = 1;
    probabilidades[indice] = probabilidad;
    if (llegada_min !== null) llegadas[indice] = llegada_min;
  }

  // Opcional: focos desde los que el modelo simuló. Sin este campo, se asume que simuló todos.
  let focosSimulados = null;
  if (datos.focos_simulados !== undefined) {
    if (!Array.isArray(datos.focos_simulados) || !datos.focos_simulados.every(f =>
      Number.isInteger(f?.x) && Number.isInteger(f?.y) && f.x >= 0 && f.x < ancho && f.y >= 0 && f.y < alto)) {
      throw new Error('focos_simulados debe ser una lista de celdas { x, y } dentro de la grilla.');
    }
    focosSimulados = datos.focos_simulados.map(({ x, y }) => ({ x, y }));
  }

  return { zona: region.id, pasada, origen: datos.origen, probabilidades, llegadas, focosSimulados };
}
