import { createNavigation } from 'next-intl/navigation';
import { routing } from './routing';

// Locale-aware Link, redirect, usePathname… Use these on the public site instead of next/link.
export const { Link, redirect, usePathname, useRouter, getPathname } = createNavigation(routing);
