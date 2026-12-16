import BookRenderer from "./book/BookRenderer";
import GenericObjectRenderer from "./generic/GenericObjectRenderer";

const rendererRegistry = new Map([
  ["book", BookRenderer],
  // Transitional aliases preserve today's visuals while allowing dedicated
  // renderers to be registered later without changing the shelf scene.
  ["notebook", BookRenderer],
  ["stationery", BookRenderer],
  ["tool", BookRenderer],
]);

export function rendererFor(object) {
  return rendererRegistry.get(object.renderType || object.type) || GenericObjectRenderer;
}

export function registerRenderer(renderType, Renderer) {
  rendererRegistry.set(renderType, Renderer);
}

