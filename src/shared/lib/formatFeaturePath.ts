export function formatFeaturePath(
  featureName: string,
  layerName: string,
): string {
  return `src/features/${featureName}/${layerName}`
}
