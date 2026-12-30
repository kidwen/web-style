import {
    booleanAttribute,
    ChangeDetectionStrategy,
    Component,
    computed,
    input,
    ViewEncapsulation,
} from '@angular/core';
import { highlightCode } from './code-highlight.utils';

@Component({
    selector: 'lib-code-highlight',
    standalone: true,
    templateUrl: './code-highlight.component.html',
    styleUrl: './code-highlight.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.ShadowDom,
})
export class CodeHighlightComponent {
    public readonly code = input('');
    /** Omit to detect the language; unsupported languages display plain text. */
    public readonly language = input('');
    public readonly lineNumbers = input(false, { transform: booleanAttribute });
    public readonly numbers = computed(() =>
        this.code()
            .split(/\r\n|\r|\n/)
            .map((_, index) => index + 1)
            .join('\n'),
    );
    public readonly highlightedCode = computed(() =>
        highlightCode(this.code(), this.language()),
    );
}
