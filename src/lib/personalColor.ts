export function personalColorTokens(color: string, dark: boolean): Record<string, string> {
  if (!/^#[0-9a-fA-F]{6}$/.test(color)) return {};
  const [r, g, b] = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), delta = max - min;
  const light = (max + min) / 2;
  const saturation = delta === 0 ? 0 : delta / (1 - Math.abs(2 * light - 1));
  let hue = 0;
  if (delta) hue = (max === r ? ((g - b) / delta + 6) % 6 : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4) * 60;
  const linear = [r, g, b].map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
  const luminance = linear[0] * .2126 + linear[1] * .7152 + linear[2] * .0722;
  const foreground = (luminance + .05) / .05 >= 1.05 / (luminance + .05) ? '0 0% 0%' : '0 0% 100%';
  const primary = `${hue} ${saturation * 100}% ${light * 100}%`;
  return {
    '--primary': primary, '--primary-foreground': foreground, '--ring': primary,
    '--accent': primary, '--accent-foreground': foreground,
    '--background': `${hue} 25% ${dark ? 8 : 97}%`,
    '--card': `${hue} ${dark ? 22 : 25}% ${dark ? 12 : 99}%`,
    '--popover': `${hue} ${dark ? 22 : 25}% ${dark ? 12 : 99}%`,
    '--secondary': `${hue} 30% ${dark ? 18 : 92}%`,
    '--secondary-foreground': `${hue} 30% ${dark ? 85 : 25}%`,
    '--border': `${hue} 20% ${dark ? 20 : 88}%`, '--input': `${hue} 20% ${dark ? 20 : 88}%`,
  };
}
