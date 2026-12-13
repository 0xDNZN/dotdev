import { execFileSync } from 'node:child_process';
import { defineConfig } from 'tsup';

// The commit the footer names (src/shell.ts), after rake and drop. A tree with tracked changes is
// not what HEAD names, so it is marked rather than passed off as the commit; with no git checkout
// at all the constant is empty and the footer omits it.
function buildCommit(): string {
  const git = (...args: string[]) =>
    execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  try {
    const head = git('rev-parse', '--short', 'HEAD');
    return git('status', '--porcelain', '--untracked-files=no') ? `${head}-dirty` : head;
  } catch {
    return '';
  }
}

export default defineConfig({
  entry: [
    'src/main.ts',
    'src/shell.ts',
    'src/shell-wallet.ts',
    'src/wallet-identity.ts',
    'src/share-target.ts',
    'src/dapps/about/dapp.ts',
    'src/dapps/projects/dapp.ts',
    'src/dapps/support/dapp.ts',
    'src/dapps/tpl/dapp.ts',
    'src/dapps/cic/dapp.ts',
    'src/dapps/cic/cic.ts',
    'src/plugins/ethereum.ts',
    'src/plugins/links.ts',
    'src/dapps/settings/dapp.ts',
    'src/dapps/settings/settings.ts',
    'src/dapps/settings/fields.ts',
    'src/dapps/settings/sync.ts',
    'src/dapps/decode/codecs.ts',
    'src/dapps/decode/keccak.ts',
    'src/dapps/decode/abi.ts',
    'src/dapps/decode/creation-code.ts',
    'src/dapps/decode/core.ts',
    'src/dapps/decode/transport.ts',
    'src/dapps/decode/signatures.ts',
    'src/dapps/decode/cache.ts',
    'src/dapps/decode/abi-source.ts',
    'src/dapps/decode/tx-source.ts',
    'src/dapps/decode/annotators.ts',
    'src/dapps/decode/decoders.ts',
    'src/dapps/decode/decoders-jwt.ts',
    'src/dapps/decode/decoders-eth-calldata.ts',
    'src/dapps/decode/decoders-abi-words.ts',
    'src/dapps/decode/decoders-url.ts',
    'src/dapps/decode/decoders-base64.ts',
    'src/dapps/decode/ui.ts',
    'src/dapps/decode/dapp.ts',
  ],
  define: { __DNZN_COMMIT__: JSON.stringify(buildCommit()) },
  // Transpile only — no bundling, no wrapping
  bundle: false,
  format: ['esm'],
  outDir: 'src',
  splitting: false,
  clean: false,
  platform: 'browser',
  target: 'es2022',
  // Output .js alongside .ts sources
  outExtension: () => ({ js: '.js' }),
});
