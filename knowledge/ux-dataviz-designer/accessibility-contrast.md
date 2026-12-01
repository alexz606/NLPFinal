# Accessibility: contrast and color (W3C WCAG 2.2)

## Contrast (Success Criterion 1.4.3, Contrast Minimum, Level AA)
> "The visual presentation of text and images of text has a contrast ratio of at least 4.5:1, except for the following: Large Text: Large-scale text and images of large-scale text have a contrast ratio of at least 3:1; Incidental: ..."

- Body text, labels, axis ticks: ≥ **4.5:1**.
- Large text (≥ 24 px, or ≥ 18.66 px bold): ≥ **3:1**.
- Non-text contrast (SC 1.4.11): graphical objects needed to understand content (chart lines, bars, focus rings) ≥ **3:1** against adjacent colors.

## Use of color (SC 1.4.1)
Color must not be the only way to convey information. For tone: number + word + color. For entity groups: icon or heading + color.

## Other criteria that apply to us
| SC | What it means here |
|---|---|
| 1.1.1 Non-text content | Charts need text alternatives (see complex-images.md) |
| 2.1.1 Keyboard | Every control works with keyboard only |
| 2.4.7 Focus visible | Clear focus outline in both themes |
| 4.1.3 Status messages | Pyodide progress announced via `role="status"` |

## Dark mode
Define every color as a token with light and dark values and check contrast in **both** themes.

## Sources
- https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html
- https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html
- https://www.w3.org/WAI/WCAG22/quickref/
