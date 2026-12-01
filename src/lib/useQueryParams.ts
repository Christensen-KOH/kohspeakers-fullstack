'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';

type Init = URLSearchParams | Record<string, string>;

/** react-router style `[params, setParams]` on top of Next's navigation hooks. */
export function useQueryParams(): [URLSearchParams, (next: Init, opts?: { replace?: boolean }) => void] {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname() ?? '/';
  const set = (next: Init, opts?: { replace?: boolean }) => {
    const qs = new URLSearchParams(next).toString();
    const url = qs ? `${pathname}?${qs}` : pathname;
    if (opts?.replace) router.replace(url, { scroll: false });
    else router.push(url, { scroll: false });
  };
  return [new URLSearchParams(params?.toString() ?? ''), set];
}
