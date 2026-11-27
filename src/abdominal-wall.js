import * as THREE from 'three';

/** Remove medial oblique aponeurosis from the displayed muscle belly so
 * external/internal oblique muscle tissue does not cover rectus abdominis.
 * The aponeurotic sheet itself is intentionally omitted in this view. */
export function splitObliqueAponeurosis(mesh, rectusBounds) {
  if (!mesh?.geometry?.getAttribute('position') || !rectusBounds || rectusBounds.isEmpty()) return null;
  mesh.updateWorldMatrix(true, false);
  const source = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
  const position = source.getAttribute('position');
  if (position.count < 3) return null;
  const side = rectusBounds.getCenter(new THREE.Vector3()).x < 0 ? -1 : 1;
  const lateralEdge = side < 0 ? rectusBounds.min.x : rectusBounds.max.x;
  const medialCut = side * lateralEdge - 0.002;
  const yMin = rectusBounds.min.y - 0.008, yMax = rectusBounds.max.y + 0.008;
  const attributes = Object.entries(source.attributes);
  const groups = [Object.fromEntries(attributes.map(([name]) => [name, []])), Object.fromEntries(attributes.map(([name]) => [name, []]))];
  const point = new THREE.Vector3();
  for (let start = 0; start + 2 < position.count; start += 3) {
    let x = 0, y = 0;
    for (let k = 0; k < 3; k++) { point.fromBufferAttribute(position, start + k).applyMatrix4(mesh.matrixWorld); x += point.x / 3; y += point.y / 3; }
    const target = groups[y >= yMin && y <= yMax && side * x < medialCut ? 1 : 0];
    for (const [name, attribute] of attributes) { const values = target[name]; for (let k = 0; k < 3; k++) { const offset = (start + k) * attribute.itemSize; for (let c = 0; c < attribute.itemSize; c++) values.push(attribute.array[offset + c]); } }
  }
  const geometries = groups.map(values => {
    const geometry = new THREE.BufferGeometry();
    for (const [name, attribute] of attributes) if (values[name].length) geometry.setAttribute(name, new THREE.BufferAttribute(new attribute.array.constructor(values[name]), attribute.itemSize, attribute.normalized));
    geometry.computeBoundingBox(); geometry.computeBoundingSphere(); return geometry;
  });
  source.dispose();
  if (!geometries[0].getAttribute('position')?.count || !geometries[1].getAttribute('position')?.count) { geometries.forEach(g => g.dispose()); return null; }
  return { muscleGeometry: geometries[0], aponeurosisGeometry: geometries[1] };
}
