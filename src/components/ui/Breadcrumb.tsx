import { ChevronRight, Home } from 'lucide-react';

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export function Breadcrumb({ items }: { items: BreadcrumbItem[] }) {
  return (
    <nav className="ds-breadcrumb" aria-label="Breadcrumb">
      <ol>
        <li><a href="/" aria-label="Home"><Home aria-hidden="true" /></a></li>
        {items.map((item, index) => {
          const current = index === items.length - 1;
          return (
            <li key={`${item.label}-${index}`}>
              <ChevronRight className="ds-breadcrumb__separator" aria-hidden="true" />
              {item.href && !current
                ? <a href={item.href}>{item.label}</a>
                : <span aria-current={current ? 'page' : undefined}>{item.label}</span>}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
