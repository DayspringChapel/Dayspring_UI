// Fixed-position coordinates in the visible viewport, including mobile zoom offsets.
export function clampMiniPlayer(position, size, viewport, margin = 12) {
    const left = viewport.left || 0, top = viewport.top || 0;
    const minX = left + margin, minY = top + margin;
    const maxX = Math.max(minX, left + viewport.width - size.width - margin);
    const maxY = Math.max(minY, top + viewport.height - size.height - margin);
    return { x: Math.min(maxX, Math.max(minX, position.x)), y: Math.min(maxY, Math.max(minY, position.y)) };
}
