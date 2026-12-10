import type { Pet } from '../types';

function svgDataUri(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function getPetAvatarSrc(pet: Pick<Pet, 'avatar_url' | 'species' | 'name'>): string {
  if (pet.avatar_url) return pet.avatar_url;
  const s = (pet.species || '').toLowerCase();

  if (s.includes('dog') || s.includes('pup') || s.includes('canine')) {
    return svgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240">
      <rect width="240" height="240" fill="#F5E9DA"/>
      <ellipse cx="58" cy="126" rx="26" ry="48" transform="rotate(14 58 126)" fill="#B57B4C"/>
      <ellipse cx="182" cy="126" rx="26" ry="48" transform="rotate(-14 182 126)" fill="#B57B4C"/>
      <circle cx="120" cy="124" r="64" fill="#E3B386"/>
      <ellipse cx="120" cy="146" rx="34" ry="26" fill="#F9EDE0"/>
      <circle cx="96" cy="112" r="8" fill="#231F20"/>
      <circle cx="144" cy="112" r="8" fill="#231F20"/>
      <circle cx="93" cy="109" r="3" fill="#FFF"/>
      <circle cx="141" cy="109" r="3" fill="#FFF"/>
      <ellipse cx="120" cy="136" rx="12" ry="9" fill="#231F20"/>
      <path d="M120 145 Q111 157 102 152 M120 145 Q129 157 138 152" stroke="#5A4537" stroke-width="3" fill="none" stroke-linecap="round"/>
    </svg>`);
  }

  if (s.includes('rabbit') || s.includes('bunny')) {
    return svgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240">
      <rect width="240" height="240" fill="#EFF4F0"/>
      <ellipse cx="90" cy="70" rx="18" ry="52" transform="rotate(-10 90 70)" fill="#FFF8EE" stroke="#E0D2C3" stroke-width="3"/>
      <ellipse cx="150" cy="70" rx="18" ry="52" transform="rotate(10 150 70)" fill="#FFF8EE" stroke="#E0D2C3" stroke-width="3"/>
      <ellipse cx="90" cy="74" rx="8" ry="34" transform="rotate(-10 90 74)" fill="#F5BFB2"/>
      <ellipse cx="150" cy="74" rx="8" ry="34" transform="rotate(10 150 74)" fill="#F5BFB2"/>
      <circle cx="120" cy="144" r="56" fill="#FFF8EE" stroke="#E0D2C3" stroke-width="3"/>
      <circle cx="98" cy="136" r="7" fill="#231F20"/>
      <circle cx="142" cy="136" r="7" fill="#231F20"/>
      <polygon points="114,152 126,152 120,159" fill="#E87A5D"/>
      <path d="M120 159 Q112 167 106 163 M120 159 Q128 167 134 163" stroke="#6B625B" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    </svg>`);
  }

  if (s.includes('bird') || s.includes('parrot') || s.includes('parakeet') || s.includes('cockatiel')) {
    return svgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240">
      <rect width="240" height="240" fill="#EEF5F4"/>
      <circle cx="120" cy="132" r="60" fill="#77B39C"/>
      <circle cx="120" cy="144" r="40" fill="#F9E59B"/>
      <circle cx="96" cy="116" r="7" fill="#231F20"/>
      <circle cx="144" cy="116" r="7" fill="#231F20"/>
      <circle cx="94" cy="113" r="2.5" fill="#FFF"/>
      <circle cx="142" cy="113" r="2.5" fill="#FFF"/>
      <polygon points="110,128 130,128 120,146" fill="#E87A5D"/>
      <ellipse cx="82" cy="130" rx="10" ry="7" fill="#E87A5D" opacity="0.45"/>
      <ellipse cx="158" cy="130" rx="10" ry="7" fill="#E87A5D" opacity="0.45"/>
    </svg>`);
  }

  if (s.includes('cat') || s.includes('kitten') || s.includes('feline')) {
    return '/uploads/mochi-portrait.svg';
  }

  // Universal warm paw portrait for hamsters, reptiles, guinea pigs, turtles, etc.
  return svgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240">
    <rect width="240" height="240" fill="#F7EFE4"/>
    <circle cx="120" cy="120" r="82" fill="#FFF9F2" stroke="#E6DDD0" stroke-width="3"/>
    <ellipse cx="120" cy="142" rx="34" ry="26" fill="#E87A5D"/>
    <circle cx="78" cy="96" r="13" fill="#E87A5D"/>
    <circle cx="105" cy="76" r="13.5" fill="#E87A5D"/>
    <circle cx="135" cy="76" r="13.5" fill="#E87A5D"/>
    <circle cx="162" cy="96" r="13" fill="#E87A5D"/>
  </svg>`);
}
