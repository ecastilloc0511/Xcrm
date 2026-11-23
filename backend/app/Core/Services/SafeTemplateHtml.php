<?php

namespace App\Core\Services;

use DOMDocument;
use DOMElement;
use DOMNode;

/** Inert email markup only; never allow active content or arbitrary CSS. */
class SafeTemplateHtml
{
    public function sanitize(string $html): string
    {
        $document = new DOMDocument('1.0', 'UTF-8');
        $previous = libxml_use_internal_errors(true);
        try {
            $document->loadHTML('<?xml encoding="UTF-8"><html><body>'.$html.'</body></html>', LIBXML_NONET | LIBXML_NOERROR | LIBXML_NOWARNING);
            $body = $document->getElementsByTagName('body')->item(0);
            if (! $body) {
                return '';
            }
            $this->clean($body);
            $result = '';
            foreach ($body->childNodes as $node) {
                $result .= $document->saveHTML($node);
            }

            return $result;
        } finally {
            libxml_clear_errors();
            libxml_use_internal_errors($previous);
        }
    }

    private function clean(DOMNode $parent): void
    {
        foreach (iterator_to_array($parent->childNodes) as $node) {
            if (! $node instanceof DOMElement) {
                if ($node->nodeType !== XML_TEXT_NODE) {
                    $parent->removeChild($node);
                }

                continue;
            }
            $tag = strtolower($node->tagName);
            if (! in_array($tag, ['div', 'span', 'p', 'br', 'hr', 'h1', 'h2', 'h3', 'h4', 'strong', 'b', 'em', 'i', 'u', 'ul', 'ol', 'li', 'table', 'thead', 'tbody', 'tr', 'td', 'th', 'a', 'img'], true)) {
                $parent->removeChild($node);

                continue;
            }
            foreach (iterator_to_array($node->attributes) as $attribute) {
                $name = strtolower($attribute->name);
                $value = $attribute->value;
                $allowed = in_array($name, ['title', 'alt'], true)
                    || (in_array($name, ['width', 'height', 'colspan', 'rowspan'], true) && preg_match('/^\d{1,4}%?$/D', $value));
                if (($tag === 'a' && $name === 'href') || ($tag === 'img' && $name === 'src')) {
                    $allowed = $this->safeUrl($value, $tag === 'a');
                }
                if ($name === 'style') {
                    $value = $this->safeStyle($value);
                    $allowed = $value !== '';
                    $node->setAttribute('style', $value);
                }
                if (! $allowed) {
                    $node->removeAttribute($attribute->name);
                }
            }
            $this->clean($node);
        }
    }

    private function safeUrl(string $value, bool $link): bool
    {
        // Placeholders are validated again after interpolation.
        if (preg_match('/^\{\{\s*[a-zA-Z0-9_.]+\s*\}\}$/D', $value)) {
            return true;
        }
        if (preg_match('/[\x00-\x20\x7f]/', $value)) {
            return false;
        }
        $scheme = strtolower(parse_url($value, PHP_URL_SCHEME) ?? '');

        return in_array($scheme, $link ? ['https', 'http', 'mailto', 'tel'] : ['https', 'http'], true);
    }

    private function safeStyle(string $style): string
    {
        $safe = [];
        foreach (explode(';', $style) as $declaration) {
            $parts = explode(':', $declaration, 2);
            if (count($parts) !== 2) {
                continue;
            }
            [$property, $value] = array_map('trim', $parts);
            $property = strtolower($property);
            if (! preg_match('/^(color|background-color|background|font-family|font-size|font-weight|font-style|line-height|text-align|text-decoration|display|vertical-align|border(-[a-z]+)*|padding(-[a-z]+)?|margin(-[a-z]+)?|width|max-width|height|max-height)$/D', $property)) {
                continue;
            }
            // No functions, URLs, escapes, markup or CSS at-rules.
            if (! preg_match('/^[a-zA-Z0-9#.,%\s{}_-]+$/D', $value)) {
                continue;
            }
            $safe[] = $property.':'.$value;
        }

        return implode(';', $safe);
    }
}
