import {
  useCallback,
  useContext,
  useEffect,
  useState,
  createContext,
  type AnchorHTMLAttributes,
  type MouseEvent,
  type ReactNode,
} from "react";

type SearchValue = string | number | boolean | undefined;

export interface NavigationTarget {
  to: string;
  search?: Record<string, SearchValue>;
  hash?: string;
  replace?: boolean;
}

export interface AppNavigationController {
  pathname: string;
  hash: string;
  navigate: (href: string, replace?: boolean) => void;
}

const AppNavigationContext = createContext<AppNavigationController | null>(null);

export function AppNavigationProvider({
  value,
  children,
}: {
  value: AppNavigationController;
  children: ReactNode;
}) {
  return <AppNavigationContext.Provider value={value}>{children}</AppNavigationContext.Provider>;
}

interface AppLinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> {
  to: string;
  search?: Record<string, SearchValue>;
  hash?: string;
  activeProps?: { className?: string };
  activeOptions?: { exact?: boolean; includeHash?: boolean };
}

export function buildHref({ to, search, hash }: NavigationTarget) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(search ?? {})) {
    if (value !== undefined) params.set(key, String(value));
  }

  const query = params.toString();
  const href = `${to}${query ? `${to.includes("?") ? "&" : "?"}${query}` : ""}`;
  return hash ? `${href}#${encodeURIComponent(hash.replace(/^#/, ""))}` : href;
}

export function useAppLocation() {
  const navigation = useContext(AppNavigationContext);
  const [location, setLocation] = useState({ pathname: "", hash: "" });

  useEffect(() => {
    const update = () =>
      setLocation({ pathname: window.location.pathname, hash: window.location.hash });
    update();
    window.addEventListener("hashchange", update);
    window.addEventListener("popstate", update);
    return () => {
      window.removeEventListener("hashchange", update);
      window.removeEventListener("popstate", update);
    };
  }, []);

  return navigation ?? location;
}

export function AppLink({
  to,
  search,
  hash,
  activeProps,
  activeOptions,
  className,
  onClick,
  target,
  download,
  children,
  ...props
}: AppLinkProps) {
  const navigation = useContext(AppNavigationContext);
  const location = useAppLocation();
  const exact = activeOptions?.exact ?? false;
  const pathActive =
    location.pathname === to ||
    (!exact && to !== "/" && location.pathname.startsWith(`${to}/`));
  const hashActive =
    !activeOptions?.includeHash ||
    !hash ||
    location.hash.replace(/^#/, "") === hash.replace(/^#/, "") ||
    (hash === "overview" && location.hash === "");
  const combinedClassName = [
    className,
    pathActive && hashActive ? activeProps?.className : undefined,
  ]
    .filter(Boolean)
    .join(" ");
  const href = buildHref({
    to,
    ...(search !== undefined ? { search } : {}),
    ...(hash !== undefined ? { hash } : {}),
  });
  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    if (
      !navigation ||
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      (target !== undefined && target !== "_self") ||
      download !== undefined
    ) {
      return;
    }

    const destination = new URL(event.currentTarget.href);
    if (destination.origin !== window.location.origin) return;

    event.preventDefault();
    navigation.navigate(`${destination.pathname}${destination.search}${destination.hash}`);
  };

  return (
    <a
      href={href}
      target={target}
      download={download}
      className={combinedClassName || undefined}
      onClick={handleClick}
      {...props}
    >
      {children}
    </a>
  );
}

export function useAppNavigate() {
  const navigation = useContext(AppNavigationContext);
  return useCallback((target: NavigationTarget) => {
    const href = buildHref(target);
    if (navigation) {
      navigation.navigate(href, target.replace);
    } else if (target.replace) {
      window.location.replace(href);
    } else {
      window.location.assign(href);
    }
  }, [navigation]);
}

export function useAppSearchParams() {
  const [search, setSearch] = useState(() => new URLSearchParams());

  useEffect(() => {
    const update = () => setSearch(new URLSearchParams(window.location.search));
    update();
    window.addEventListener("popstate", update);
    return () => window.removeEventListener("popstate", update);
  }, []);

  return search;
}
