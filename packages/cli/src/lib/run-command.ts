import type { Options } from 'execa';
import { execa } from 'execa';

import logger from './logger.js';
import { getWorkspaceRoot } from './workspace.js';

interface RunCommandOptions extends Options {
  captureOutput?: boolean;
  allowFailure?: boolean;
}

type RunCommandResult = Awaited<ReturnType<typeof execa>>;

export async function runCommand(
  description: string,
  command: string,
  args: readonly string[],
  options?: RunCommandOptions
): Promise<RunCommandResult> {
  const { captureOutput = false, allowFailure = false, ...execaOptions } =
    options ?? {};

  logger.info(description);

  const result = await execa(command, args, {
    cwd: execaOptions.cwd ?? getWorkspaceRoot(),
    stdout: captureOutput ? 'pipe' : 'inherit',
    stderr: 'inherit',
    reject: false,
    ...execaOptions,
  });

  if (result.exitCode !== 0) {
    if (allowFailure) {
      logger.warn(
        `${description} completed with exit code ${result.exitCode}. See logs for details.`
      );
    } else {
      logger.error(
        `${description} failed with exit code ${result.exitCode}. See logs for details.`
      );
      throw new Error(
        `${description} failed with exit code ${result.exitCode}`
      );
    }
  } else {
    logger.info(`${description} completed successfully.`);
  }

  return result as RunCommandResult;
}
