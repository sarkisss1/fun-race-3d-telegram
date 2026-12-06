import test from 'node:test';
import assert from 'node:assert/strict';
import { disposeObjectTree } from '../src/resource-utils.js';

function mesh(geometry, material) {
  return { geometry, material, children: [] };
}

function group(...children) {
  return {
    children,
    traverse(callback) {
      const visit = (node) => {
        callback(node);
        for (const child of node.children ?? []) visit(child);
      };
      visit(this);
    }
  };
}

test('disposes obstacle geometries and owned materials, but preserves shared materials', () => {
  let geometryDisposals = 0;
  let ownedMaterialDisposals = 0;
  let sharedMaterialDisposals = 0;
  const geometry = { dispose() { geometryDisposals++; } };
  const ownedMaterial = { dispose() { ownedMaterialDisposals++; } };
  const sharedMaterial = { dispose() { sharedMaterialDisposals++; } };
  const root = group(
    mesh(geometry, sharedMaterial),
    mesh({ dispose() { geometryDisposals++; } }, [ownedMaterial, sharedMaterial])
  );

  disposeObjectTree(root, new Set([sharedMaterial]));

  assert.equal(geometryDisposals, 2, 'every obstacle geometry must be released');
  assert.equal(ownedMaterialDisposals, 1, 'obstacle-owned warning material must be released');
  assert.equal(sharedMaterialDisposals, 0, 'materials shared with the rest of the scene must remain alive');
});

test('does not dispose the same geometry or owned material twice', () => {
  let geometryDisposals = 0;
  let materialDisposals = 0;
  const geometry = { dispose() { geometryDisposals++; } };
  const material = { dispose() { materialDisposals++; } };
  const root = group(mesh(geometry, material), mesh(geometry, material));

  disposeObjectTree(root);

  assert.equal(geometryDisposals, 1);
  assert.equal(materialDisposals, 1);
});
