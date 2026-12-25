/**
 * Scoped Asciidoctor extension (`asciidoc.extensions` in the playbook). Registers `cite:[]` and `bibliography::[]`.
 *
 * Antora only accepts this function if its source starts with `function ...(registry`. A method shorthand such as
 * `register(registry, context)` is skipped with a warning, and the first parameter must be named `registry`.
 */
import type {AsciidoctorExtensionContext, AsciidoctorRegistry} from "./antora-types";

// Antora requires the first parameter to be named `registry`, so the unused-parameter rule is disabled until package 1.
// oxlint-disable-next-line eslint/no-unused-vars
export function register(registry: AsciidoctorRegistry, _context: AsciidoctorExtensionContext): void {
    // Added in package 1 (cite:[<id>]) and package 2 (bibliography::[]).
}
