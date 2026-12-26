#!/usr/bin/env node
/**
 * Builds and signs public/yall-texts.shortcut, the Apple Shortcut behind "Text everyone". iOS lets
 * no app send a text by itself; a shortcut the host installed may. It takes
 * `{ "texts": [{ "phone": "...", "text": "..." }] }` and sends each its own message, in order.
 *
 * Any web page can ask iOS to run a shortcut, so it only ever sends texts carrying a yall invite.
 *
 *   node scripts/build-shortcut.mjs     # on a signed-in Mac; commit the result
 */
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const INVITES = 'https://yall.jpc.io/e/';

const attachment = (Value) => ({ Value, WFSerializationType: 'WFTextTokenAttachment' });
const INPUT = attachment({ Type: 'ExtensionInput' });
const REPEAT_ITEM = attachment({ Type: 'Variable', VariableName: 'Repeat Item' });
const outputOf = ({ WFWorkflowActionParameters: { UUID } }, OutputName) =>
  attachment({ Type: 'ActionOutput', OutputUUID: UUID, OutputName });
/** Text that is one variable and nothing else. */
const textOf = ({ Value }) => ({
  Value: { string: '￼', attachmentsByRange: { '{0, 1}': Value } },
  WFSerializationType: 'WFTextTokenString',
});

const action = (name, parameters) => ({
  WFWorkflowActionIdentifier: `is.workflow.actions.${name}`,
  WFWorkflowActionParameters: { UUID: randomUUID().toUpperCase(), ...parameters },
});
const valueFor = (WFDictionaryKey, WFInput) =>
  action('getvalueforkey', { WFDictionaryKey, WFInput });
/** A block's opening and closing actions. */
const block = (name, parameters) => {
  const GroupingIdentifier = randomUUID().toUpperCase();
  return [
    action(name, { GroupingIdentifier, WFControlFlowMode: 0, ...parameters }),
    action(name, { GroupingIdentifier, WFControlFlowMode: 2 }),
  ];
};

const request = action('detect.dictionary', { WFInput: INPUT });
const texts = valueFor('texts', outputOf(request, 'Dictionary'));
const [each, endEach] = block('repeat.each', { WFInput: outputOf(texts, 'Dictionary Value') });
const phone = valueFor('phone', REPEAT_ITEM);
const text = valueFor('text', REPEAT_ITEM);
const [ifInvite, endIf] = block('conditional', {
  WFCondition: 99, // contains
  WFConditionalActionString: INVITES,
  WFInput: { Type: 'Variable', Variable: outputOf(text, 'Dictionary Value') },
});
const number = action('detect.phonenumber', { WFInput: outputOf(phone, 'Dictionary Value') });
const send = action('sendmessage', {
  IntentAppDefinition: {
    BundleIdentifier: 'com.apple.MobileSMS',
    Name: 'Messages',
    TeamIdentifier: '0000000000',
  },
  ShowWhenRun: false,
  WFSendMessageActionRecipients: outputOf(number, 'Phone Numbers'),
  WFSendMessageContent: textOf(outputOf(text, 'Dictionary Value')),
});

const workflow = {
  WFWorkflowActions: [request, texts, each, phone, text, ifInvite, number, send, endIf, endEach],
  WFWorkflowClientVersion: '2605.0.5',
  WFWorkflowHasOutputFallback: false,
  WFWorkflowHasShortcutInputVariables: true,
  WFWorkflowIcon: { WFWorkflowIconGlyphNumber: 59412, WFWorkflowIconStartColor: 4282601983 },
  WFWorkflowImportQuestions: [],
  WFWorkflowInputContentItemClasses: ['WFStringContentItem', 'WFDictionaryContentItem'],
  WFWorkflowMinimumClientVersion: 900,
  WFWorkflowMinimumClientVersionString: '900',
  WFWorkflowOutputContentItemClasses: [],
  WFWorkflowTypes: [],
};

const dir = mkdtempSync(join(tmpdir(), 'yall-shortcut-'));
const raw = join(dir, 'raw.shortcut');
writeFileSync(raw, JSON.stringify(workflow));
execFileSync('plutil', ['-convert', 'binary1', raw]);
execFileSync('shortcuts', [
  ...['sign', '--mode', 'anyone'],
  ...['--input', raw, '--output', 'public/yall-texts.shortcut'],
]);
rmSync(dir, { recursive: true });
console.log('✓ signed public/yall-texts.shortcut');
