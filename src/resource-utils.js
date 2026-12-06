export function disposeObjectTree(root, sharedMaterials = new Set()) {
  const geometries = new Set();
  const materials = new Set();

  root.traverse((node) => {
    if (node.geometry) geometries.add(node.geometry);
    const nodeMaterials = Array.isArray(node.material)
      ? node.material
      : [node.material];
    for (const material of nodeMaterials) {
      if (material && !sharedMaterials.has(material)) materials.add(material);
    }
  });

  for (const geometry of geometries) geometry.dispose();
  for (const material of materials) material.dispose();
}
