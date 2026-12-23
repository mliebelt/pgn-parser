import {GameComment, PgnMove, Tags, MessagesObject} from '@mliebelt/pgn-types'
export type StartRule = 'pgn' | 'game' | 'tags' | 'games'
export type PgnOptions = { startRule: StartRule, fen?: string, comments?: 'merged' | 'separate' }
export type ParseTree = { tags?: Tags, gameComment?: GameComment, moves: PgnMove[] } & MessagesObject

/** The result with the option `comments: 'separate'`: each comment is its own element, instead of all merged into one. */
export type SeparateCommentsOptions = PgnOptions & { comments: 'separate' }
export type PgnMoveSeparateComments = Omit<PgnMove, 'commentDiag' | 'commentMove' | 'commentAfter' | 'variations'> & {
    commentDiag: GameComment[], commentMove?: string[], commentAfter?: string[], variations: PgnMoveSeparateComments[][] }
export type ParseTreeSeparateComments = Omit<ParseTree, 'moves' | 'gameComment'> & { gameComment?: GameComment[], moves: PgnMoveSeparateComments[] }

export type Turn = "w"|"b"