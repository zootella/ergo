import {test, expect, describe, beforeAll, afterAll} from 'vitest'
import {
	isInt,
	checkInt,
	isInt0,
	checkInt0,
	isInt1,
	checkInt1,
	isString,
	checkString,
	isText,
	checkText,
	trim,
	cut,
	cutLast,
	cut2,
	cutAfterLast,
	deindent,
	Size,
	saySize4,
	Time,
	sayDuration,
	sayTimeRemaining,
	sayTimeRemainingCoarse,
	sayTimeRace,
	tickToText,
	textToTick,
	tickToIso,
	isoToTick,
	isTick,
	sayTick,
	month_names,
	day_names,
	Tag,
	isTag,
	checkTag,
	tag_length,
	sha1,
	sha256,
	blake3,
	Sha1,
	Sha256,
	Blake3,
	hashText,
	Data,
	Bin,
	hashFile,
	hashStream,
	FujiHasher,
	isOutlineName,
	checkOutlineName,
	Outline,
	textToOutline,
	dataToOutline,
	dataToQuoted,
	quotedToData,
	spanEncode,
	spanDecode,
	intToText,
	textToInt,
	intToBase62,
	base62ToInt,
	isNumerals,
	checkNumerals,
	takeNumerals,
	isLuhn,
	mulberryData,
	hash_size,
	hash_length,
	isHash,
	checkHash,
	randomBetween,
	prefix_alphabet,
	otpPrefix,
	otpGenerate,
	sameText,
	checkSameText,
	passwordBits,
	passwordHash,
	symmetricMakeKey,
	encryptData,
	decryptData,
	hmacSha1,
	hmacSha256,
	curveMakeSigningKeys,
	curveMakeAgreementKeys,
	curveSign,
	curveVerify,
	curveDerive,
	totp_constants,
	isTotpSecret,
	checkTotpSecret,
	isTotpCode,
	checkTotpCode,
	totpEnroll,
	totpIdentifier,
	totpValidate,
	totpGenerate,
	hashCashMine,
	hashCashSolve,
	hashCashValidate,
} from './ergo.js'
import {call} from './driver.js'
import {startEditions, stopEditions, chosenEditions} from './editions.js'
import {readdirSync, readFileSync} from 'node:fs'
import {join, dirname} from 'node:path'
import {fileURLToPath} from 'node:url'

//                 _
// __   _____  ___| |_ ___  _ __ ___
// \ \ / / _ \/ __| __/ _ \| '__/ __|
//  \ V /  __/ (__| || (_) | |  \__ \
//   \_/ \___|\___|\__\___/|_|  |___/
//

// the editions this run drives, all four unless ERGO_EDITIONS names some, like ERGO_EDITIONS=javascript pnpm test; the blocks below that test javascript alone, in-process, run only when javascript is one of them
const chosen_editions = chosenEditions()
const javascript_chosen = chosen_editions.includes('javascript')

// the shared vectors beside this edition: every case from every json file in tests/
const vectors_directory = join(dirname(fileURLToPath(import.meta.url)), '..', 'tests')
const vector_cases = readdirSync(vectors_directory)
	.filter(f => f.endsWith('.json'))
	.flatMap(f => JSON.parse(readFileSync(join(vectors_directory, f), 'utf8')))

// a call that refuses, the way a throws vector or a scripted refusal expects; an unknown function refuses everything, so it can't pass a throws vector, or a scripted refusal either
async function expectRefused(promise, label) {
	let refusal = await promise.then(() => undefined, e => e)
	expect(refusal, `${label ?? ''} answered instead of refusing`).toBeInstanceOf(Error)
	expect(refusal.message, label).not.toMatch(/unknown function: /)
}

// name a case the way it reads: saySize4(10000) five digits of bytes, so the next unit up
function describeVector(c) {
	return `${c.function}(${c.input.map(a => JSON.stringify(a)).join(', ')}) ${c.note ?? ''}`
}

describe.skipIf(!javascript_chosen)('vectors, javascript in-process', () => {
	for (let c of vector_cases) {
		test(describeVector(c), async () => {
			if (c.throws) await expectRefused(call(c.function, c.input))
			else expect(await call(c.function, c.input)).toEqual(c.output)
		})
	}
})

//      _
//  ___(_)_______
// / __| |_  / _ \
// \__ \ |/ /  __/
// |___/_/___\___|
//

describe.skipIf(!javascript_chosen)('int', () => {
	test('asks whether a number is an integer every edition holds exactly', () => {
		// #region int
		let carried = isInt(9007199254740991) // true: 2^53 - 1, the largest integer every edition holds exactly
		let past = isInt(2 ** 53) // false: past the ceiling, where a double can't tell one integer from the next
		let checked = checkInt(1344230277300) // passes an integer through, or throws because the caller handed it something that isn't one
		// #endregion int
		expect([carried, past, checked]).toEqual([true, false, 1344230277300])
	})
	test('three ranges of integer, each starting where its name says', () => {
		expect(isInt(-5) && !isInt0(-5) && !isInt1(-5)).toBe(true) // each range starts where its name says
		expect(isInt(0) && isInt0(0) && !isInt1(0)).toBe(true)
		expect(isInt(1) && isInt0(1) && isInt1(1)).toBe(true)
		expect(isInt(7) && isInt0(7) && isInt1(7)).toBe(true)

		function none(i) {
			expect(!isInt(i) && !isInt0(i) && !isInt1(i)).toBe(true) // a value none of the three accept
		}
		none() // nothing
		none(null)
		none(2.5) // a fraction
		none('5') // text that compares as five and concatenates instead of adding
		none(true) // compares as one
		none(5n) // a BigInt, a separate type that throws when mixed into arithmetic
		none(NaN)
		none(Infinity)
		none(Number.MAX_SAFE_INTEGER + 1) // one past the largest javascript still holds exactly, where it starts rounding without saying so

		expect(isInt(Number.MAX_SAFE_INTEGER) && isInt(Number.MIN_SAFE_INTEGER)).toBe(true) // the range runs this far each way
		expect(isInt0(-0)).toBe(true) // negative zero is a distinct value that equals zero, and prints as "0"

		expect(checkInt(-7)).toBe(-7) // each passes the value through
		expect(checkInt0(0)).toBe(0) // including zero, which is falsy and still correct
		expect(checkInt1(1)).toBe(1)
		expect(() => checkInt0(-1)).toThrow()
		expect(() => checkInt1(0)).toThrow()
	})
})

//  _            _
// | |_ _____  _| |_
// | __/ _ \ \/ / __|
// | ||  __/>  <| |_
//  \__\___/_/\_\\__|
//

describe.skipIf(!javascript_chosen)('text', () => {
	test('trims text, asks whether it holds anything, cuts it at a tag, and takes the indent off a multiline string', () => {
		// #region text
		let name = trim('  Alice  ') // "Alice": whitespace off both ends, by unicode's list in every edition
		let blank = isText('   ') // false: nothing there but whitespace
		let c = cut('key=value', '=') // found, with "key" before the tag and "value" after it
		let note = deindent`
			line one
				line two
		` // "line one\n  line two\n": the first line's indent comes off every line
		// #endregion text
		expect(name).toBe('Alice')
		expect(blank).toBe(false)
		expect(c).toEqual({found: true, before: 'key', tag: '=', after: 'value'})
		expect(note).toBe('line one\n  line two\n')
	})
	test('asks whether a value is a string, and whether a string is text', () => {
		expect(isText('a')).toBe(true)
		expect(isText('a b')).toBe(true) // whitespace inside is part of the text
		expect(isText('a  b\tc\nd')).toBe(true) // of any kind and amount

		expect(isText()).toBe(false) // nothing
		expect(isText('')).toBe(false) // empty string
		expect(isText(' ')).toBe(false) // just spaces
		expect(isText(7)).toBe(false) // non-string
		expect(isText('\t\r\n')).toBe(false) // nonprinting characters

		expect(isText(' a ')).toBe(false) // whitespace at either end, and it's not text
		expect(isText(' a')).toBe(false) // whitespace at the start
		expect(isText('a ')).toBe(false) // or at the end
		expect(isText('a\n')).toBe(false) // a trailing newline counts, the one a line read from a file often carries
		expect(isText('\ta')).toBe(false)
		expect(isText('a\u00a0')).toBe(false) // a no-break space, which trim takes off like any other

		expect(isString()).toBe(false)
		expect(isString(5)).toBe(false)
		expect(isString('')).toBe(true) // isString requires a string, but blank is ok
		expect(isString(' ')).toBe(true)
		expect(isString('a')).toBe(true)

		expect(checkText('a')).toBe('a') // each check passes its value through
		expect(checkString('')).toBe('') // here a blank one, which is falsy and still correct
		expect(() => checkText(' ')).toThrow() // isText and checkText want a string that's not blank, and that trim leaves as it is
		expect(() => checkText(' a ')).toThrow()
		expect(() => checkString(5)).toThrow()
	})
	test("trims by unicode's list of whitespace, which differs from javascript's own at exactly two characters", () => {
		expect(trim('  a b  ')).toBe('a b') // off both ends, and never from the middle
		expect(trim(' \u00a0a\u3000')).toBe('a') // a no-break space and an ideographic space are whitespace too
		expect(trim('')).toBe('')
		expect(trim(' \t\n ')).toBe('')
		expect(() => trim(5)).toThrow()

		expect(trim('a\u0085')).toBe('a') // unicode calls the next line control whitespace, and javascript's trim doesn't
		expect('a\u0085'.trim()).toBe('a\u0085')
		expect(trim('\ufeffa')).toBe('\ufeffa') // javascript's trim takes off the byte order mark, which unicode doesn't call whitespace
		expect('\ufeffa'.trim()).toBe('a')
		expect(isText('\ufeff')).toBe(true) // so a byte order mark alone is text
		expect(isText('\u0085')).toBe(false) // and a next line control alone isn't
		expect(isText('\ufeffa')).toBe(true) // and a mark at the start of text leaves it text, for the caller to take off on purpose
		expect(isText('a\u0085')).toBe(false) // while a next line control at the end doesn't

		let differ = [] // every character of the basic plane, where all 25 of unicode's whitespace characters live, trimmed both ways
		for (let c = 0; c <= 0xffff; c++) {
			if (c >= 0xd800 && c <= 0xdfff) continue // half of a surrogate pair isn't a character
			let s = String.fromCharCode(c)
			if (trim(s) != s.trim()) differ.push(c)
		}
		expect(differ).toEqual([0x85, 0xfeff])
	})
	test('cuts text around a tag', () => {
		let s, c
		s = 'red<a>green<a>blue'
		c = cut(s, '<a>')
		expect(c).toEqual({found: true, before: 'red', tag: '<a>', after: 'green<a>blue'})
		c = cutLast(s, '<a>')
		expect(c).toEqual({found: true, before: 'red<a>green', tag: '<a>', after: 'blue'})
		expect(c.before + c.tag + c.after).toBe(s) // we include tag so you can assemble s from given parts

		c = cut(s, '<b>')
		expect(c).toEqual({found: false, before: s, tag: '', after: ''})
		c = cutLast(s, '<b>')
		expect(c).toEqual({found: false, before: s, tag: '', after: ''}) // all before so you can move forward in a loop until after is blank

		c = cut2(s, '<a>', '<a>')
		expect(c).toEqual({found: true, before: 'red', tag1: '<a>', middle: 'green', tag2: '<a>', after: 'blue'})
		expect(cut2('red<a>green', '<a>', '<b>')).toEqual({
			found: false,
			before: 'red<a>green',
			tag1: '',
			middle: '',
			tag2: '',
			after: '',
		}) // both must be found

		expect(cutAfterLast('Some_Prefix_ValueValue', '_')).toBe('ValueValue')
		expect(() => cutAfterLast('NoPrefix', '_')).toThrow() // make sure s is what we expect
	})
	test('cuts at any tag of at least one character, whitespace included, and refuses a blank one', () => {
		expect(cut('first second', ' ')).toEqual({found: true, before: 'first', tag: ' ', after: 'second'}) // a space can be the tag
		expect(cut('line one\nline two', '\n').after).toBe('line two') // and so can a newline
		expect(cut('', 'x')).toEqual({found: false, before: '', tag: '', after: ''}) // blank text to search is fine

		expect(() => cut('abc', '')).toThrow() // a blank tag would be found at the start of everything
		expect(() => cutLast('abc', '')).toThrow()
		expect(() => cut('abc', 5)).toThrow()
		expect(() => cut(5, 'a')).toThrow()

		let words = [] // a loop that cuts until nothing is left, which a blank tag would never let end
		let rest = 'a b c'
		while (rest) {
			let c = cut(rest, ' ')
			words.push(c.before)
			rest = c.after
		}
		expect(words).toEqual(['a', 'b', 'c'])
	})
	test('deindent lets a multiline template literal indent with the code around it', () => {
		let name1 = 'Alice'
		let name2 = 'Bob'
		expect(deindent`Hello ${name1} and ${name2}`).toBe('Hello Alice and Bob\n')

		// now you can indent a multiline string with the surrounding code
		let s1 = deindent`
			1. Introduction
			2. Summary of Purpose
				2a. Detail about Particular Purpose
			3. Action Plan
		`
		// rather than having to do this
		let s2 = deindent`1. Introduction
2. Summary of Purpose
  2a. Detail about Particular Purpose
3. Action Plan
`
		expect(s1).toBe(s2) // and they're the same!
		expect(s1).toBe('1. Introduction\n2. Summary of Purpose\n  2a. Detail about Particular Purpose\n3. Action Plan\n')
	})
	test('demonstration of deindent, with the shape of its output in view', () => {
		let s = deindent`
			A
				B
			C
		`
		expect('\n↓\n' + s + '↑').toBe('\n↓\nA\n  B\nC\n↑') // newlines so you can see output between vertical arrows
	})
	test('deindent counts a tab as two spaces, takes whitespace off the end of each line, and refuses to be called as a function', () => {
		expect(deindent`
\t\tA
\t\t\tB
\t\tC
`).toBe('A\n  B\nC\n') // a tab at the start of a line is two spaces of indent
		expect(deindent`a\r\nb\rc`).toBe('a\nb\nc\n') // every kind of line ending becomes \n
		expect(deindent`
			a \u00a0
				\u3000
			b
		`).toBe('a\n\nb\n') // whitespace by unicode's list leaves the end of each line, and a line of it alone becomes a blank line that stays, here in the middle
		expect(deindent`${5} and ${null}`).toBe('5 and null\n') // fields fill in the way a template literal fills them
		expect(() => deindent('a')).toThrow() // you probably called this like a function
	})
})

describe.skipIf(!javascript_chosen)('Size', () => {
	test('names a number of bytes, and says one', () => {
		// #region size
		let buffer = new Uint8Array(64 * Size.kb) // a buffer of 64 kibibytes, rather than a bare 65536
		let said = saySize4(123456789) // "117 MB": four digits or less, with a unit
		// #endregion size
		expect(buffer.length).toBe(65536)
		expect(said).toBe('117 MB')
	})
})

//  _   _
// | |_(_)_ __ ___   ___
// | __| | '_ ` _ \ / _ \
// | |_| | | | | | |  __/
//  \__|_|_| |_| |_|\___|
//

describe.skipIf(!javascript_chosen)('Time', () => {
	test('names a span of milliseconds', () => {
		// #region time
		let deadline = 1700000000000 + 2 * Time.hour // two hours after a tick, which counts milliseconds since 1970
		// #endregion time
		expect(deadline).toBe(1700007200000)
	})
	test('says a span for a person', () => {
		// #region sayduration
		let took = sayDuration(2 * Time.hour + 5 * Time.minute, '# hours # minutes') // "2 hours 5 minutes": the template is the sentence, with # where each number goes
		let ago = sayDuration(3 * Time.day, 'about # days ago') // "about 3 days ago"
		let left = sayTimeRemaining(9 * Time.minute + 59 * Time.second) // "9m 59s": one or two units, whichever matter at the size
		let race = sayTimeRace(5 * Time.minute + 15 * Time.second + 223) // "5'15\"223": to the millisecond, the way a race is timed
		// #endregion sayduration
		expect([took, ago, left, race]).toEqual(['2 hours 5 minutes', 'about 3 days ago', '9m 59s', `5'15"223`])
	})
	test('demonstration of sayDuration, a guided tour of saying a span of time', () => {
		// a template is the sentence you want, with a # wherever a number goes and a unit after each #
		expect(sayDuration(2 * Time.hour + 5 * Time.minute, '# hours # minutes')).toBe('2 hours 5 minutes')

		// whole words come out singular for exactly 1, so write the plural and let sayDuration choose
		expect(sayDuration(Time.hour + Time.minute, '# hours # minutes')).toBe('1 hour 1 minute')

		// name the units you want, and the largest takes everything above it: a year in days, in weeks, or in hours
		expect(sayDuration(Time.year, '# days')).toBe('365 days')
		expect(sayDuration(Time.year, '# weeks')).toBe('52 weeks')
		expect(sayDuration(Time.year, '# hours')).toBe('8766 hours') // a year is 365 and a quarter days, and here the quarter day shows

		// everything rounds down, so whatever is smaller than the smallest unit goes unsaid
		expect(sayDuration(2 * Time.hour - 1, '# hours')).toBe('1 hour') // a millisecond short of two hours is still one hour

		// short forms for tight spaces: a single letter never changes, and a short plural like hrs is singular for exactly 1
		expect(sayDuration(Time.day + 2 * Time.hour + 3 * Time.minute, '#d #h #m')).toBe('1d 2h 3m')
		expect(sayDuration(Time.hour + 5 * Time.minute, '# hr # min')).toBe('1 hr 5 min')
		expect(sayDuration(Time.hour + Time.minute, '# hrs # mins')).toBe('1 hr 1 min')
		expect(sayDuration(2 * Time.year + 3 * Time.month, '# yrs # mos')).toBe('2 yrs 3 mos') // the way a profile says how long someone held a job

		// units can be written in lowercase, title case, or all capitals, and keep it
		expect(sayDuration(3 * Time.day + 4 * Time.hour, '# Days # Hours Left')).toBe('3 Days 4 Hours Left')
		expect(sayDuration(Time.hour, '# HOURS')).toBe('1 HOUR')

		// a bare m is minutes on its own, as in a feed, and months where only months fit, between years and the units below a month
		expect(sayDuration(5 * Time.minute, '#m ago')).toBe('5m ago')
		expect(sayDuration(Time.year + 2 * Time.month + 3 * Time.day, '#y #m #d')).toBe('1y 2m 3d')
		expect(sayDuration(Time.week + 2 * Time.day + 3 * Time.hour + 30 * Time.minute, '#w #d #h #m')).toBe('1w 2d 3h 30m') // the way an issue tracker logs work

		// seconds alone can take a fraction, tenths, hundredths, or thousandths, rounded down, for a stopwatch or a benchmark
		expect(sayDuration(83456, '# minutes #.### seconds')).toBe('1 minute 23.456 seconds')
		expect(sayDuration(83456, '#.#s')).toBe('83.4s')

		// zeros at the start drop away with the text after them, so one template can count up a task of any length
		expect(sayDuration(32 * Time.minute + 55458, '#d #h #m #.##s')).toBe('32m 55.45s') // half an hour in, from a template ready to say days
		let full = '# years, # months, # days, # hours, # minutes, #.### seconds'
		expect(sayDuration(Time.day + 250, full)).toBe('1 day, 0 hours, 0 minutes, 0.250 seconds') // a zero between two others stays, rather than "1 day, 0.250 seconds", which reads like a slip
		expect(sayDuration(0, full)).toBe('0.000 seconds') // and when every unit is zero, the smallest says so

		// the smallest unit a template names is the precision it asks for, so it always shows, even on an exact amount
		expect(sayDuration(Time.minute, '#m #s')).toBe('1m 0s')
		expect(sayDuration(2 * Time.hour + 5 * Time.minute, full)).toBe('2 hours, 5 minutes, 0.000 seconds')

		// words around the tags are fine, since a unit only counts right after a #
		expect(sayDuration(3 * Time.hour, 'about # hours ago')).toBe('about 3 hours ago')
		expect(sayDuration(2 * Time.hour + 5 * Time.minute, '# hours and # minutes')).toBe('2 hours and 5 minutes') // the d in "and" is only a letter
		expect(sayDuration(2 * Time.hour, '# hours and # minutes')).toBe('2 hours and 0 minutes') // the minutes are the precision, so they show at zero, and the sentence keeps its "and"
		expect(sayDuration(3 * Time.day, '# days of the last 10')).toBe('3 days of the last 10') // and numbers of your own are only text

		// how long ago something happened is one tick subtracted from another, so keep times as ticks and say the span at the very end
		let landed = 1344230277300 // the Curiosity landing
		let later = landed + 3 * Time.day + 4 * Time.hour
		expect(sayDuration(later - landed, 'landed # days ago')).toBe('landed 3 days ago')

		// subtract the other way, and a negative span says its size with a minus sign in front
		expect(sayDuration(landed - later, '# days # hours')).toBe('-3 days 4 hours')
		expect(sayDuration(-30 * Time.second, '# minutes')).toBe('0 minutes') // unless what it says is zero
	})
	test('pitfalls of sayDuration, and what to write instead', () => {
		// a year is Time.year, 365 and a quarter days, and a month is a twelfth of that, so a calendar year of 365 days falls a quarter day short
		expect(sayDuration(365 * Time.day, '# years, # months, # days')).toBe('11 months, 30 days')
		expect(sayDuration(30 * Time.day, '# months, # days')).toBe('30 days') // and 30 days is a little short of a month
		expect(sayDuration(Time.year, '# years, # months, # days')).toBe('1 year, 0 months, 0 days') // while a span built from Time comes out round

		// write the plural; a singular word in the template is a short tag and some letters, so it never changes
		expect(sayDuration(5 * Time.day, '# day')).toBe('5 day') // d, and then "ay"

		// on its own, a bare m is minutes, so say months alone with mo
		expect(sayDuration(3 * Time.month, '#m')).toBe('131490m')
		expect(sayDuration(3 * Time.month, '#mo')).toBe('3mo')

		// a # right before a unit's letter is a tag, so keep hashtags out of the template
		expect(sayDuration(5 * Time.hour, 'posted # hours ago #hiring')).toBe('posted 5 hours ago 5hiring') // #h, and then "iring"

		// each # after the point is a digit always written, the way Excel writes 0.000, not the way it writes #.###
		expect(sayDuration(1500, '#.### seconds')).toBe('1.500 seconds')

		// a fraction only says seconds; before any other unit it's text, written as it is
		expect(sayDuration(5 * Time.minute, '#.## minutes')).toBe('#.## minutes')

		// list units from largest to smallest; out of order, each still gets its share, and each is written where it sits
		expect(sayDuration(2 * Time.hour + 5 * Time.minute, '# minutes # hours')).toBe('5 minutes 2 hours')

		// the smallest unit always shows, so where a trailing zero would read oddly, choose the template by the span's size, the way sayTimeRemaining does
		expect(sayDuration(27 * Time.hour, '# days # hr # min')).toBe('1 day 3 hr 0 min') // a map would say "1 day 3 hr", from "# days # hr" for a trip of a day or more

		// the minus sign of a negative span goes in front of everything, words included, so choose the template by the sign
		expect(sayDuration(-3 * Time.hour, 'about # hours ago')).toBe('-about 3 hours ago') // for a time still to come, write "in # hours" and say -span
	})
	test('demonstration of three shortcuts that choose their own template: time remaining, coarse, and race', () => {
		// sayTimeRemaining says one or two units, whichever matter at the span's size: two while the larger is a single digit, then one
		let remaining = [
			45 * Time.second,
			Time.minute,
			9 * Time.minute + 59 * Time.second,
			10 * Time.minute,
			Time.hour + 30 * Time.minute,
			10 * Time.hour,
			3 * Time.day - 1,
			3 * Time.day,
		].map(sayTimeRemaining)
		expect(remaining).toEqual([
			'45s',
			'1m 0s', // the seconds are its precision here, so they show at zero
			'9m 59s',
			'10m', // ten minutes and up drops the seconds
			'1h 30m',
			'10h',
			'71h', // hours up to 71, plainer than "2d 23h" for something that finishes this week
			'3d',
		])
		expect(sayTimeRemaining(-90 * Time.second)).toBe('-1m 30s') // overdue, with a minus sign in front

		// sayTimeRemainingCoarse rounds the seconds down to a multiple of 5, so a countdown on a page steps rather than flickers
		expect(sayTimeRemainingCoarse(37 * Time.second)).toBe('35s')
		expect(sayTimeRemainingCoarse(97 * Time.second)).toBe('1m 35s')
		expect([5, 4, 3, 2, 1, 0].map(n => sayTimeRemainingCoarse(n * Time.second))).toEqual([
			'5s',
			'4s',
			'3s',
			'2s',
			'1s',
			'0s',
		]) // but the last five seconds count down one at a time

		// sayTimeRace says how long something took to the millisecond, the way a race is timed
		expect(sayTimeRace(5 * Time.minute + 15 * Time.second + 223)).toBe(`5'15"223`)
		expect(sayTimeRace(7)).toBe(`0'00"007`) // seconds and milliseconds padded, so every time reads the same way
		expect(sayTimeRace(75 * Time.minute)).toBe(`75'00"000`) // the minutes take everything above them
		expect(sayTimeRace(-1234)).toBe(`-0'01"234`) // a negative span, like a split behind the leader

		// each refuses what sayDuration does: a span past the integer ceiling, or anything that isn't a number
		expect(() => sayTimeRemaining(Number.MAX_SAFE_INTEGER + 1)).toThrow()
		expect(() => sayTimeRemainingCoarse('5')).toThrow()
		expect(() => sayTimeRace(NaN)).toThrow()
	})
	test('in javascript, a span drops its fraction of a millisecond, and the say functions refuse what is not a number or a template', () => {
		// the shared vectors pin every edition alike; these are the cases only javascript and python can hand over, since rust and go take whole numbers by their types
		expect(sayDuration(1500.9, '#.###s')).toBe('1.500s') // a fraction of a millisecond drops away, as from performance.now()
		expect(sayDuration(-1500.9, '#.###s')).toBe('-1.500s') // toward zero, so the sign stays with the size
		expect(sayDuration(-0.5, '#s')).toBe('0s') // and a negative that rounds to zero has no sign
		expect(sayTimeRace(1234.5)).toBe(`0'01"234`)
		expect(isInt(1.5) || isInt('5') || isInt(NaN)).toBe(false) // isInt is strict, since it asks about an integer to carry, not one to say
		expect(() => sayDuration('5', '# seconds')).toThrow() // text isn't a number
		expect(() => sayDuration(NaN, '# seconds')).toThrow()
		expect(() => sayDuration(Infinity, '# seconds')).toThrow()
		expect(() => sayDuration(true, '# seconds')).toThrow() // nor is a boolean
		expect(() => sayDuration(0, 7)).toThrow() // a template must be text
		expect(() => sayDuration(0)).toThrow()
	})
})

//  _   _      _
// | |_(_) ___| | __
// | __| |/ __| |/ /
// | |_| | (__|   <
//  \__|_|\___|_|\_\
//

describe.skipIf(!javascript_chosen)('tick', () => {
	test('writes a tick two ways, and reads each back exactly', () => {
		// #region tick
		let t = 1344230277300 // a tick: milliseconds since 1970, the way Date.now() counts; this one is the Curiosity landing
		let text = tickToText(t) // "2012aug6.0517.57300", as short as the moment allows
		let iso = tickToIso(t) // "2012-08-06T05:17:57.300Z", always 24 characters
		let same = textToTick(text) == t && isoToTick(iso) == t // true: each form reads back to exactly t, and refuses any text its writer wouldn't produce
		let asked = isTick(-1) // false: ask about a number from outside, like a clock or a file's modified time, before handing it to a function that takes a tick
		// #endregion tick
		expect(text).toBe('2012aug6.0517.57300')
		expect(iso).toBe('2012-08-06T05:17:57.300Z')
		expect(same).toBe(true)
		expect(asked).toBe(false)
	})
	test('says a tick for a person', () => {
		// #region saytick
		let t = 1344230277300 // the Curiosity landing
		let page = sayTick(t, 'Dddd, Mmmm D, YYYY') // "Monday, August 6, 2012": uppercase tags are the calendar
		let log = sayTick(t, 'YYYY-MM-DD hh24:mm:ss.ttt') // "2012-08-06 05:17:57.300": lowercase tags are the clock
		let clock = sayTick(t, 'h12:mm AA') // "5:17 AM"
		// #endregion saytick
		expect([page, log, clock]).toEqual(['Monday, August 6, 2012', '2012-08-06 05:17:57.300', '5:17 AM'])
	})
	test('demonstration of saying a tick in any shape, for a page, a person, or a log', () => {
		let t = 1344230277300 // the Curiosity landing again: Monday, August 6, 2012, at 5:17:57.300 in the morning, utc

		// uppercase tags are the calendar, lowercase tags are the clock, and everything else is written as it is
		expect(sayTick(t, 'YYYY-MM-DD')).toBe('2012-08-06')
		expect(sayTick(t, 'hh24:mm:ss')).toBe('05:17:57')

		// the iso form, built from tags; T and Z aren't tags, so they pass through, and ttt is the milliseconds
		expect(sayTick(t, 'YYYY-MM-DDThh24:mm:ss.tttZ')).toBe('2012-08-06T05:17:57.300Z')
		expect(sayTick(t, 'YYYY-MM-DDThh24:mm:ss.tttZ')).toBe(tickToIso(t)) // the same text tickToIso writes, though only tickToIso's comes with a reader

		// for a blog or a page, with names in the case of their tags
		expect(sayTick(t, 'Dddd, Mmmm D, YYYY')).toBe('Monday, August 6, 2012')
		expect(sayTick(t, 'Mmm D, YYYY')).toBe('Aug 6, 2012')
		expect(sayTick(t, 'Ddd Mmm D')).toBe('Mon Aug 6')
		expect(sayTick(t, 'DDD MMM D')).toBe('MON AUG 6') // all capitals, for a heading or a stamp
		expect(sayTick(t, 'ddd mmm D')).toBe('mon aug 6') // and all lowercase, the way the short form writes its months

		// the twelve-hour clock, with am and pm in four forms; pairing them with h12 or hh12 is up to the template
		expect(sayTick(t, 'h12:mm AA')).toBe('5:17 AM')
		expect(sayTick(t, 'hh12:mm aa')).toBe('05:17 am')
		expect(sayTick(t, 'h12:mmA')).toBe('5:17A')
		expect(sayTick(t, 'h12:mma')).toBe('5:17a')

		// for a log file, every field padded so the lines align and sort as text, with the fraction as fine as you need
		expect(sayTick(t, 'YYYY-MM-DD hh24:mm:ss.ttt')).toBe('2012-08-06 05:17:57.300')
		expect(sayTick(t, 'YYYY-MM-DD hh24:mm:ss.t')).toBe('2012-08-06 05:17:57.3') // t, tt, and ttt are tenths, hundredths, and thousandths, rounded down
		expect(sayTick(t, 'YYYYMMDD-hh24mmss')).toBe('20120806-051757') // a file name that sorts, with no colons for the file systems that refuse them

		// numbers in the order different places write a date; the tags neither know nor care whose order it is
		expect(sayTick(t, 'M/D/YYYY')).toBe('8/6/2012')
		expect(sayTick(t, 'DD.MM.YYYY')).toBe('06.08.2012')

		// sayTick writes the tick's fields as they fall in utc, so for the clock on someone's wall, shift the tick by their offset first
		let pacific = t - 7 * Time.hour // pacific daylight time is seven hours behind utc; t - new Date(t).getTimezoneOffset() * Time.minute shifts to this machine's own
		expect(sayTick(pacific, 'Dddd, Mmmm D, h12:mm AA')).toBe('Sunday, August 5, 10:17 PM') // back across midnight, to the evening before

		// the template is read once, left to right, taking the longest tag at each position
		expect(sayTick(t, 'YYYYY')).toBe('2012Y') // YYYY, and then a Y that isn't a tag
		expect(sayTick(t, 'MMMMM')).toBe('AUGUST8') // MMMM, and then M
		expect(sayTick(t, 'h12:m')).toBe('5:m') // the minute is mm and always two digits, so a lone m is only a letter; five past is :05, never :5
		expect(sayTick(t, 'h12:mm a.m.')).toBe('5:17 a.m.') // which lets a.m. and p.m. keep their periods, the way the associated press writes them
		expect(sayTick(t, 'MMM')).toBe('AUG') // and a value is never read again, so the A in AUG stays a letter rather than becoming AM or PM

		// keep words out of the template: say the date with a small one, and put what it writes into the text around it
		expect(`Posted ${sayTick(t, 'Mmm D')} at ${sayTick(t, 'h12:mm AA')}`).toBe('Posted Aug 6 at 5:17 AM')
		expect(sayTick(t, 'Posted Mmm D at h12:mm AA')).toBe('Pos3ed Aug 6 a3 5:17 AM') // because written into the template, the t in "Posted" and the a and t in "at" are tags
	})
	test('in javascript, sayTick drops a fraction of a millisecond, keeps its names frozen, and refuses what is not a number or a template', () => {
		expect(sayTick(1344230277300.7, 'ss.ttt')).toBe('57.300') // a fraction of a millisecond drops down to the millisecond the moment falls in
		expect(() => sayTick(-0.5, 'YYYY')).toThrow() // which, half a millisecond before 1970, is not a tick
		expect(() => sayTick('5', 'YYYY')).toThrow() // text isn't a number
		expect(() => sayTick(NaN, 'YYYY')).toThrow()
		expect(() => sayTick(true, 'YYYY')).toThrow()
		expect(() => sayTick(0, 7)).toThrow() // a template must be text
		expect(() => sayTick(0)).toThrow()
		expect(Object.isFrozen(month_names) && Object.isFrozen(day_names)).toBe(true) // so a caller can't change them under sayTick and the short form
		expect(month_names[8].slice(0, 3).toLowerCase()).toBe('sep') // the first three letters are the short name, which the short form writes in lowercase
	})
	test('sayTick agrees with tickToIso on every tick the shared vectors pin', () => {
		// the ticks the tick vectors write or read: unit boundaries, leap days, and both edges of the range
		let ticks = new Set()
		for (let c of vector_cases) {
			if (c.throws) continue // a refusal's input isn't a tick
			if (c.function == 'tickToIso' || c.function == 'tickToText') ticks.add(c.input[0])
			if (c.function == 'isoToTick' || c.function == 'textToTick') ticks.add(c.output)
		}
		expect(ticks.has(0) && ticks.has(253402300799999)).toBe(true) // among them both edges of the range, so the check below reaches them
		for (let t of ticks) expect(sayTick(t, 'YYYY-MM-DDThh24:mm:ss.tttZ'), String(t)).toBe(tickToIso(t)) // built from tags, the iso form comes out the same as the platform writes it
	})
})

//  _
// | |_ __ _  __ _
// | __/ _` |/ _` |
// | || (_| | (_| |
//  \__\__,_|\__, |
//           |___/

describe.skipIf(!javascript_chosen)('Tag', () => {
	test('makes a tag, and recognizes it', () => {
		// #region tag
		let t = Tag() // a new tag, like "AgKxru95C7jFp5iPuK9O7": 21 letters and numerals from the operating system's random source
		let valid = isTag(t) // true
		let invalid = isTag('not a tag') // false
		let same = checkTag(t) // returns t, or throws because the caller handed it something that isn't a tag
		// #endregion tag
		expect(t.length).toBe(tag_length)
		expect(valid).toBe(true)
		expect(invalid).toBe(false)
		expect(same).toBe(t)
	})
})

//      _       _
//   __| | __ _| |_ __ _
//  / _` |/ _` | __/ _` |
// | (_| | (_| | || (_| |
//  \__,_|\__,_|\__\__,_|
//

describe.skipIf(!javascript_chosen)('Data', () => {
	test('holds bytes, and speaks every form they travel in', () => {
		// #region data
		let d = Data({text: 'hello'}) // bytes, from text
		let forms = [d.base16(), d.base32(), d.base62(), d.base64()] // out in any form: 68656c6c6f, NBSWY3DP, Q6LhR6z, aGVsbG8=
		let back = Data({base62: 'Q6LhR6z'}).text() // and back from any, each read exactly: "hello"
		let part = d.clipView(1, 3).text() // part of it, without copying: "el"
		let b = Bin(6) // a set number of bytes, filled a byte or a Data at a time
		b.add(d)
		b.add(0x21)
		let whole = b.data().text() // "hello!"
		// #endregion data
		expect(forms).toEqual(['68656c6c6f', 'NBSWY3DP', 'Q6LhR6z', 'aGVsbG8='])
		expect(back).toBe('hello')
		expect(part).toBe('el')
		expect(whole).toBe('hello!')
	})
	test('demonstration of javascript arrays and buffers through clipping while intentionally choosing viewing or copying', () => {
		let text = 'ABCDEFGHIJKL' // 12 letters
		let encoder = new TextEncoder()
		let a = encoder.encode(text) // turn the text into bytes; makes a buffer and returns an array that looks at the buffer
		let b = a.buffer // get a reference to the underlying buffer
		expect(a instanceof Uint8Array).toBe(true)
		expect(b instanceof ArrayBuffer).toBe(true)

		expect(a.length).toBe(12)
		expect(a.byteLength).toBe(12) // arrays have .length and .byteLength
		expect(b.byteLength).toBe(12) // buffers only have .byteLength
		let {start, end, length} = {start: 3, end: 6, length: 3} // most js apis take (start, end) but some take (start, length)

		let a1 = a.subarray(start, end) // (1) array, view
		let a2 = a.slice(start, end) // (2) array, copy: array slice makes a copy
		let a3 = new Uint8Array(b, start, length) // (3) buffer, view: note length here, not end
		let b4 = b.slice(start, end) // (4) buffer, copy: buffer slice makes a copy
		let a4 = new Uint8Array(b4) // and the array constructor clips a new view around the given buffer

		expect(a1 instanceof Uint8Array).toBe(true)
		expect(a2 instanceof Uint8Array).toBe(true)
		expect(a3 instanceof Uint8Array).toBe(true)
		expect(a4 instanceof Uint8Array).toBe(true) // array methods subarray and slice and array constructor make arrays
		expect(b4 instanceof ArrayBuffer).toBe(true) // buffer slice produces a buffer
		expect(Data({array: a1}).text()).toBe('DEF') // and a Data looks at any of them the same way
		expect(Data({buffer: b4}).text()).toBe('DEF')
	})

	// the tests below pin what a Data is as a javascript object, which the shared vectors can't see, since json carries values and not memory
	test('looks at the array or buffer it was given without copying, and clipView looks where clipCopy copies', () => {
		let a = new Uint8Array([0x41, 0x42, 0x43, 0x44, 0x45, 0x46]) // ABCDEF
		let d = Data({array: a})
		expect(d.array()).toBe(a) // the very array it was given
		let view = d.clipView(1, 5) // BCDE, looking at a
		let copy = d.clipCopy(1, 5) // BCDE, in bytes of its own
		let inner = view.clipView(1, 3) // CD, since a clip of a clip counts from the clip
		expect(inner.base16()).toBe('4344')

		a[2] = 0x63 // change the C beneath all of them to c
		expect(d.get(2)).toBe(0x63)
		expect(view.get(1)).toBe(0x63) // a view sees the change
		expect(inner.get(0)).toBe(0x63) // and so does a view of a view
		expect(copy.get(1)).toBe(0x43) // a copy doesn't
		inner.array()[1] = 0x64 // and a write through a view reaches the bytes beneath
		expect(a[3]).toBe(0x64)

		let buffer = new ArrayBuffer(3)
		let b = Data({buffer}) // a Data over all of a buffer, also without copying
		new Uint8Array(buffer).set([0x78, 0x79, 0x7a])
		expect(b.text()).toBe('xyz')
		expect(b.array().buffer).toBe(buffer)
	})
	test('works out each form once and keeps it, and keeps the form it was made from as given', () => {
		let a = new Uint8Array([0x61, 0x62, 0x63]) // abc
		let d = Data({array: a})
		expect(d.base16()).toBe('616263') // worked out on first ask, and kept
		a[0] = 0x7a // change the a beneath it to z
		expect(d.get(0)).toBe(0x7a) // the bytes are what they are now
		expect(d.base16()).toBe('616263') // but a form already written stays as it was
		expect(d.text()).toBe('zbc') // and a form not yet asked for is written from the bytes as they are now
		expect(d.base62()).toBe(Data({text: 'zbc'}).base62())

		let t = Data({text: 'abc'})
		t.array()[0] = 0x7a
		expect(t.text()).toBe('abc') // the text it was made from, kept as given
		expect(t.base16()).toBe('7a6263') // while the other forms follow the bytes
		let s = Data({base16: '616263'})
		s.array()[0] = 0x7a
		expect(s.base16()).toBe('616263') // the same for a form it was read from
		expect(s.text()).toBe('zbc')
	})
	test('made from several forms at once, takes the first in a fixed order', () => {
		// one byte in each form, each a different byte, so the answer shows which form won
		let forms = {
			array: new Uint8Array([0x01]),
			buffer: new Uint8Array([0x02]).buffer,
			text: '\u0003',
			base16: '04',
			base32: Data({base16: '05'}).base32(),
			base62: Data({base16: '06'}).base62(),
			base64: Data({base16: '07'}).base64(),
			random: 8, // eight random bytes, told apart by their size
		}
		let names = Object.keys(forms)
		for (let i = 0; i < names.length; i++) {
			let p = Object.fromEntries(names.slice(i).map(name => [name, forms[name]])) // this form and every one after it
			let d = Data(p)
			if (names[i] == 'random') expect(d.size()).toBe(8)
			else expect(d.base16(), names[i]).toBe('0' + (i + 1))
		}
	})
	test('in javascript, refuses a form of the wrong type, or none', async () => {
		let refused = [
			{}, // no form at all
			{array: [0x41]}, // a plain array, where a Uint8Array belongs
			{buffer: new Uint8Array(1)}, // an array, where a buffer belongs
			{text: 5},
			{base16: 0x41},
			{random: '3'},
			{random: -1},
			{random: 1.5},
			{random: null},
			{text: '\ud800'}, // a lone surrogate, half of a pair, which has no UTF-8
		]
		for (let p of refused) expect(() => Data(p), JSON.stringify(p)).toThrow()
		expect(() => Data()).toThrow()
		expect(() => Data({base16: '41'}).get(0.5)).toThrow() // and an index that isn't a whole number
		await expect(sha256('abc')).rejects.toThrow() // and the functions that take a Data refuse anything else
		expect(() => Bin(3).add('abc')).toThrow()
	})
	test('fills a large random request in steps', () => {
		let size = 3 * 65536 + 16 // getRandomValues fills at most 65536 bytes a call, so this takes four
		let d = Data({random: size})
		expect(d.size()).toBe(size)
		for (let i = 0; i < size; i += 65536) {
			let step = d.clipView(i, Math.min(i + 65536, size)).array()
			expect(step.some(b => b != 0)).toBe(true) // each step got its bytes, since a step of random bytes that are all zero won't happen
		}
	})
	test('says its type, and keeps its bytes out of json', () => {
		let d = Data({text: 'secret'})
		expect(d.type).toBe('Data')
		expect(JSON.stringify(d)).toBe('{"type":"Data"}')
	})
})

//  _               _
// | |__   __ _ ___| |__
// | '_ \ / _` / __| '_ \
// | | | | (_| \__ \ | | |
// |_| |_|\__,_|___/_| |_|
//

// the three hashes by name, with the function that takes all the bytes at once and the hasher that takes a piece at a time
const hash_pairs = [['sha1', sha1, Sha1], ['sha256', sha256, Sha256], ['blake3', blake3, Blake3]]

describe.skipIf(!javascript_chosen)('hash', () => {
	test('hashes bytes all at once, and a file a piece at a time', async () => {
		// #region hash
		let d = await sha256(Data({text: 'hello'})) // all at once, for bytes already in memory: a Data of 32 bytes, out in any form
		let file = new Blob(['hello']) // or a File the user chose, of any size
		let hashers = [Sha1(), Sha256(), Blake3()] // or a piece at a time, all three from one read of the file
		let reader = file.stream().getReader()
		while (true) {
			let {done, value} = await reader.read()
			if (done) break
			for (let h of hashers) h.update(Data({array: value})) // a Data looks at each read without copying it
		}
		let [d1, d256, db3] = hashers.map(h => h.digest())
		// #endregion hash
		expect(d.base16()).toBe('2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824')
		expect(d1.base16()).toBe('aaf4c61ddcc5e8a2dabede0f3b482cd9aea9434d')
		expect(d256.base16()).toBe(d.base16())
		expect(db3.base16()).toBe('ea8f163db38682925e4491c5e58d4bb3506ef8c14eb78a86e908c5624a67200f')
		expect(await hashText('hello')).toBe((await sha256(Data({text: 'hello'}))).base32()) // and the shortcut for text, in base32
	})
	test("digest doesn't finish a hasher, which keeps going for the hash of everything so far", async () => {
		let a = Data({text: 'a'})
		let ab = Data({text: 'ab'})
		for (let [name, all, Hasher] of hash_pairs) {
			let h = Hasher()
			h.update(a)
			expect(h.digest().base16(), name).toBe((await all(a)).base16())
			expect(h.digest().base16(), name).toBe((await all(a)).base16()) // a second digest is the same answer
			h.update(ab.clipView(1, 2))
			expect(h.digest().base16(), name).toBe((await all(ab)).base16()) // and the hasher took more after both
		}
	})
})

describe.skipIf(!javascript_chosen)('fuji hashes', () => {
	test('hash a file quickly by its tips, and wholly by its pieces', async () => {
		// #region fuji
		let file = new Blob(['hello']) // or a File the user chose, of any size
		let {tipHash} = await hashFile({file, size: file.size}) // the tip hash, from a few small slices of the file
		let {pieceHash} = await hashStream({stream: file.stream(), size: file.size}) // the piece hash, from one read of all of it, which gives the tip hash too

		let hasher = FujiHasher({size: 5}) // or feed one the pieces as they arrive, like the chunks of an upload
		await hasher.update(Data({text: 'he'}))
		await hasher.update(Data({text: 'llo'}))
		let both = await hasher.digest() // both hashes, the same as from the stream
		// #endregion fuji
		expect(both.tipHash.base32()).toBe(tipHash.base32())
		expect(both.pieceHash.base32()).toBe(pieceHash.base32())
		expect(tipHash.base32()).toBe('BSOEFHWYKUFE2ZEYFGKAE2X4IZXTXXCDJZQ2YRGKLMAETUJDTIHQ')
		expect(pieceHash.base32()).toBe('AD4G5U6L4LJC4DYUIUSFRIYHH5KMRVHCLOQQAKAPNNPFCRAUIV3Q')
		expect(tipHash.base32()).toBe(await hashText('Fuji.Tips.SHA256.4KiB.5.hello')) // confirm matching results when performing the hashing by hand ✏️
	})
})

//              _   _ _
//   ___  _   _| |_| (_)_ __   ___
//  / _ \| | | | __| | | '_ \ / _ \
// | (_) | |_| | |_| | | | | |  __/
//  \___/ \__,_|\__|_|_|_| |_|\___|
//

describe.skipIf(!javascript_chosen)('Outline', () => {
	test('reads an outline from text, navigates it, builds on it, and writes it back as text and as bytes', () => {
		// #region outline
		let o = textToOutline(deindent`
			orchard:
				tree:"apple"
				basket:
					color:"red"  # a comment, which the reader skips
		`) // read from text written by hand, contents in any order
		let tree = o.n('tree').value().text() // "apple": n navigates to a name
		o.m('basket').m('count').value(Data({text: '12'})) // m makes as it navigates, so a chain builds as it goes
		let text = o.text() // written back sorted, at every level, two spaces an indent
		let back = dataToOutline(o.data()).text() == text // true: the bytes, the canonical form, read back to the same outline
		// #endregion outline
		expect(tree).toBe('apple')
		expect(text).toBe('orchard:\n  basket:\n    color:"red"\n    count:"12"\n  tree:"apple"\n')
		expect(back).toBe(true)
	})
	test('main usage: build from a template literal, read through the navigation API, round-trip through text and binary', () => {
		let o = textToOutline(deindent`
			orchard:
				tree:"apple"
				season:"autumn"
				basket:
					color:"red"
					count:"12"
		`)

		// n navigates to a named outline and throws if missing; m makes it if missing then navigates
		expect(o.n('tree').value().text()).toBe('apple')
		expect(o.n('basket').n('color').value().text()).toBe('red')
		expect(() => o.n('missing')).toThrow() // thrown, not silent
		o.m('picker').value(Data({text: 'bear'})) // create and set in one step
		expect(o.n('picker').value().text()).toBe('bear')

		// round-trip through both serialization formats, confirming identity
		expect(textToOutline(o.text()).data().base16()).toBe(o.data().base16()) // text → outline → same bytes
		expect(dataToOutline(o.data()).text()).toBe(o.text()) // binary → outline → same text
	})
	test('binary form is deterministic: the same information always produces the same bytes, regardless of insert order', () => {
		// two outlines constructed differently, but with the same information
		let a = Outline('garden')
		a.m('beds').m('flowers').add(Outline('name', Data({text: 'marigold'})))
		a.m('beds').m('herbs').add(Outline('name', Data({text: 'basil'})))
		a.add(Outline('season', Data({text: 'spring'})))

		let b = textToOutline(deindent`
			garden:
				season:"spring"
				beds:
					herbs:
						name:"basil"
					flowers:
						name:"marigold"
		`)

		// identical bytes means the hash of an outline is a stable identity for its contents
		expect(a.data().base16()).toBe(b.data().base16())
	})
	test('contents: add, has, list, remove, clear', () => {
		let o = Outline('pantry')

		// add takes an Outline, a name string, or Data; multiple outlines can share a name, and unnamed outlines are supported
		o.add(Outline('jar', Data({text: 'honey'})))
		o.add(Outline('jar', Data({text: 'jam'})))
		o.add('crock') // string shorthand: adds an outline with this name and no value
		o.add(Data({text: 'salt'})) // data shorthand: adds an unnamed outline with this value
		o.add(Data({text: 'pepper'}))

		expect(o.length()).toBe(5)
		expect(o.has('jar')).toBe(true)
		expect(o.has('jug')).toBe(false)

		// list returns all contained outlines with a given name, or all unnamed if no name passed
		expect(o.list('jar').length).toBe(2)
		expect(o.list().length).toBe(2) // the two unnamed

		// null and blank lookups both mean "look for blank name"
		expect(o.list(null).length).toBe(2)
		expect(o.list('').length).toBe(2)

		o.remove('jar')
		expect(o.length()).toBe(3)
		expect(o.list('jar').length).toBe(0)

		o.clear() // discards value and contents, but keeps the name
		expect(o.length()).toBe(0)
		expect(o.name()).toBe('pantry')
	})
	test('validation: names must be [a-z0-9], values must be Data or null', () => {
		// names are restricted to lowercase letters and digits; no ambiguity like the HTTP header case-folding mess
		expect(() => Outline('Key1')).toThrow() // uppercase
		expect(() => Outline('key-1')).toThrow() // punctuation
		expect(() => Outline().name(' ')).toThrow() // whitespace
		expect(() => Outline().n('Key1')).toThrow() // lookups validate too, so you get a loud error instead of a silent "not found"

		// values are Data, and a Data of no bytes is no value; null clears to it
		let o = Outline('x')
		expect(() => o.value(42)).toThrow()
		expect(() => o.value('just a string')).toThrow()
		o.value(Data({text: 'something'}))
		expect(o.value().text()).toBe('something')
		o.value(null) // null always valid, clears to no value
		expect(o.value().size()).toBe(0)
	})
	test('textToOutline indent algorithm: root at zero, child indents can be any width but must be consistent among siblings', () => {
		// dots stand in for spaces so the indentation is visible at a glance, immune to editor auto-formatting
		let dots = s => s.replace(/\./g, ' ')
		let good = s => expect(() => textToOutline(dots(s))).not.toThrow()
		let poor = s => expect(() => textToOutline(dots(s))).toThrow()

		good(deindent`
			a:
			..b:
			..c:
		`) // two children at the same indent

		good(deindent`
			a:
			....b:
			....c:
		`) // 4-space works too--it's about consistency, not width

		good(deindent`
			a:
			....b:
			......c:
			......e:
			..........f:
			..........g:
			....d:
		`) // deeper levels can use different widths, each parent's contents just need to agree among themselves

		poor(deindent`
			..a:
		`) // root must be at zero indent

		poor(deindent`
			a:
			b:
		`) // two roots at zero indent is two outlines, not one

		poor(deindent`
			a:
			..b:
			c:
		`) // outdenting back to zero is also two roots

		poor(deindent`
			a:
			..b:
			.c:
		`) // a child at an indent that doesn't match its siblings is ambiguous
	})
	test("textToOutline rejects malformed structure; quoted encoding in values throws through quotedToData's own validation", () => {
		// structural errors
		expect(() => textToOutline('')).toThrow() // no outline to parse
		expect(() => textToOutline('nocolon')).toThrow() // line without a colon--can't split name from value
		expect(() =>
			textToOutline(deindent`
				a:
					b:
				c:
			`)
		).toThrow() // valid tree followed by a second root

		// a blank-everywhere line--no name, no value, no contents--is the minimum valid outline
		let o = textToOutline(':')
		expect(o.name() == '' && o.value().size() == 0 && o.length() == 0).toBe(true)
	})
	test('textToOutline accepts trailing whitespace and # comments on each line, so pasted or hand-edited text tolerates reasonable sloppiness', () => {
		// dots stand in for spaces so the trailing whitespace is visible
		let dots = s => s.replace(/\./g, ' ')
		let good = s => expect(() => textToOutline(dots(s))).not.toThrow()
		let poor = s => expect(() => textToOutline(dots(s))).toThrow()

		// baseline: no trailing content
		good(deindent`
			a:
			..b:"7"
		`)

		// trailing whitespace after the value
		good(deindent`
			a:
			..b:"7".
		`)

		// # starts a comment; everything from # to end of line is ignored
		good(deindent`
			a:
			..b:"7"#comment
		`)

		// whitespace between the value and the comment is fine
		good(deindent`
			a:
			..b:"7".#comment
		`)

		// a line that's only a comment is skipped, like a blank line, at any indent
		good(deindent`
			#a note above
			a:
			....#a note at an indent of its own
			..b:"7"
		`)

		// # inside a quoted value is not a comment marker
		good(deindent`
			a:
			..b:"room #9"
		`)

		// trailing content that is neither whitespace nor a comment is rejected
		poor(deindent`
			a:
			..b:"7".extra
		`)
	})
	test('span encoding: variable-length integer used for size prefixes in the binary form', () => {
		function both(n, base16) {
			expect(spanEncode(n).base16()).toBe(base16) // encode
			expect(spanDecode(Data({base16}), 0)).toEqual({value: n, bytesRead: base16.length / 2}) // decode
		}

		// boundaries at each byte threshold--7 bits per byte, up to 4 bytes
		both(0, '00')
		both(127, '7f') // 1 byte: 0 through 127
		both(128, '8001')
		both(16383, 'ff7f') // 2 bytes: 128 through 16383
		both(16384, '808001')
		both(2097151, 'ffff7f') // 3 bytes: 16384 through 2097151
		both(2097152, '80808001')
		both(268435455, 'ffffff7f') // 4 bytes: 2097152 through 268435455
		expect(spanDecode(Data({base16: '00ff7f'}), 1)).toEqual({value: 16383, bytesRead: 2}) // and from partway into the bytes, the way a reader moves through them

		// encode rejects out of range
		expect(() => spanEncode(-1)).toThrow()
		expect(() => spanEncode(268435456)).toThrow() // one past the 4-byte cap

		// decode rejects non-canonical and truncated input
		expect(() => spanDecode(Data({base16: '8000'}), 0)).toThrow() // non-canonical: two bytes encoding the value 0, canonical is one byte '00'
		expect(() => spanDecode(Data({base16: '80'}), 0)).toThrow() // truncated: continuation bit set with no next byte
		expect(() => spanDecode(Data({base16: '80808080'}), 0)).toThrow() // four continuation bytes and no end, past the 4-byte cap
	})
	test('names: is and check ask about a name from outside, and only undefined, null, and blank mean no name', () => {
		expect(isOutlineName('key1')).toBe(true)
		expect(isOutlineName('')).toBe(true) // blank is a name, the blank one
		expect(isOutlineName('Key1')).toBe(false)
		expect(isOutlineName('key 1')).toBe(false)
		expect(isOutlineName(5)).toBe(false)
		expect(isOutlineName(null)).toBe(false) // null isn't a name, though a lookup takes it to mean the blank one
		expect(checkOutlineName('key1')).toBe('key1')
		expect(() => checkOutlineName('Key1')).toThrow()

		let o = Outline('x')
		o.add(Data({text: 'unnamed'}))
		expect(o.list(undefined).length).toBe(1) // undefined and null mean the blank name
		expect(o.list(null).length).toBe(1)
		expect(() => o.list(0)).toThrow() // and 0 and false, though falsy, don't
		expect(() => o.list(false)).toThrow()
	})
	test('values: no value is a Data of no bytes, the same in memory, in text, and in binary', () => {
		let o = Outline('x')
		expect(o.value().size()).toBe(0) // a new outline has no value, which is an empty Data, never null
		o.value(Data({base16: ''})) // and an empty Data set as a value is no value
		expect(o.text()).toBe('x:\n')
		expect(o.data().base16()).toBe('01780000') // the name's span 01 and the name x, then 00 for no value and 00 for no contents
		expect(dataToOutline(o.data()).value().size()).toBe(0) // and it reads back the same way
		expect(textToOutline('x:').value().size()).toBe(0)
	})
	test('writers sort a copy, so text and bytes come out canonical and the outline stays as it was built', () => {
		let o = Outline('x')
		o.add('b')
		o.add('a')
		expect(o.text()).toBe('x:\n  a:\n  b:\n') // the text comes out sorted
		expect(o.data().base16()).toBe('017800080161000001620000') // and so do the bytes: x, then a, then b
		expect(o.get(0).name()).toBe('b') // while the outline keeps the order it was built in
		expect(o.get(1).name()).toBe('a')
		o.sort() // and sorts in place only when asked
		expect(o.get(0).name()).toBe('a')
	})
	test('the binary reader refuses contents out of order, so the same information is always the same bytes', () => {
		expect(dataToOutline(Data({base16: '017800080161000001620000'})).text()).toBe('x:\n  a:\n  b:\n') // x, holding a and then b
		expect(() => dataToOutline(Data({base16: '017800080162000001610000'}))).toThrow() // x, holding b and then a, out of order
		expect(dataToOutline(Data({base16: '017800080161000001610000'})).length()).toBe(2) // and two the same are fine, since a tie isn't out of order
	})
	test('binary form: arbitrary trees round-trip through dataToOutline and back, and trailing or malformed input is refused', () => {
		let roundTrip = o => expect(dataToOutline(o.data()).data().base16()).toBe(o.data().base16())

		roundTrip(Outline()) // empty outline
		roundTrip(Outline('leaf', Data({text: 'value'}))) // simple leaf
		let deep = Outline('a')
		deep.m('b').m('c').m('d').value(Data({text: 'deep'}))
		roundTrip(deep)
		let mix = Outline('mix')
		mix.add(Data({base16: '01'}))
		mix.add(Data({base16: '02'}))
		mix.add(Outline('tag', Data({text: 'label'})))
		roundTrip(mix) // mixed named and unnamed contents

		expect(() => dataToOutline(Data({base16: '000000ff'}))).toThrow() // trailing byte after a valid empty outline
	})
	test('serialization rejects cycles with a clear error, not an unhelpful RangeError from stack exhaustion', () => {
		// require a clean throw, not a stack overflow--the point is to give the caller a meaningful error
		let rejectsCycle = f => expect(f).toThrow(/appears twice in its tree/)

		// simplest cycle: an outline that contains itself
		let self = Outline('self')
		self.add(self)
		rejectsCycle(() => self.data())
		rejectsCycle(() => self.text())
		rejectsCycle(() => self.sort()) // and sort, which walks the whole tree too

		// longer cycle: two outlines containing each other
		let a = Outline('a')
		let b = Outline('b')
		a.add(b)
		b.add(a)
		rejectsCycle(() => a.data())
		rejectsCycle(() => a.text())
		rejectsCycle(() => a.sort())

		// DAG (the same outline instance referenced from two sibling subtrees) is also rejected--the text form can't express sharing, so the binary form won't either
		let shared = Outline('shared', Data({text: 'value'}))
		let dag = Outline('dag')
		dag.m('left').add(shared)
		dag.m('right').add(shared)
		rejectsCycle(() => dag.data())
		rejectsCycle(() => dag.text())
		rejectsCycle(() => dag.sort())
	})
	test('a deep outline, a thousand levels down, goes through every walk: both writers, both readers, sort, compare, and the check for cycles', () => {
		// a chain of outlines named a, a thousand and one deep, with a value at the bottom
		let chain = bottom => {
			let top = Outline('a')
			let o = top
			for (let i = 0; i < 1000; i++) o = o.m('a')
			o.value(Data({base16: bottom}))
			return top
		}
		let bottomOf = o => {
			while (o.length() > 0) o = o.get(0)
			return o
		}
		let deep = {depth: 1001} // past the default depth of 256, which a caller with outlines this deep raises

		// two chains the same all the way down but the value at the bottom, added in the wrong order, so putting them in order compares a thousand levels deep
		let o = Outline('x')
		o.add(chain('01'))
		o.add(chain('00'))
		let d = o.data()
		let t = o.text()
		expect(bottomOf(o.get(0)).value().base16()).toBe('01') // the writers sorted a copy, and left the outline as it was
		expect(bottomOf(dataToOutline(d, deep).get(0)).value().base16()).toBe('00') // while the bytes came out in order
		expect(dataToOutline(d, deep).data().base16()).toBe(d.base16()) // and round-trip
		expect(dataToOutline(d, deep).text()).toBe(t) // and read to the same text
		expect(textToOutline(t, deep).data().base16()).toBe(d.base16()) // which reads to the same bytes
		o.sort()
		expect(bottomOf(o.get(0)).value().base16()).toBe('00') // sort in place, too

		// the two chains' bytes swapped, out of order a thousand levels down, which the binary reader finds and refuses
		let header = 5 // the root is its name span 01, its name x, no value 00, and a contents span of two bytes, then the two chains, the same size
		let half = (d.size() - header) / 2
		let swapped = Bin(d.size())
		swapped.add(d.clipView(0, header))
		swapped.add(d.clipView(header + half, d.size()))
		swapped.add(d.clipView(header, header + half))
		expect(() => dataToOutline(swapped.data(), deep)).toThrow(/out of order/)

		// and a cycle at the bottom of a chain, which the check finds before anything walks into it
		let top = chain('01')
		bottomOf(top).add(top)
		expect(() => top.data()).toThrow(/appears twice in its tree/)
		expect(() => top.sort()).toThrow(/appears twice in its tree/)

		// a comb, a thousand deep, each level holding a leaf with a value and the next level down, written the same in any order and from sloppy hand-written text
		let comb = Outline('comb')
		let level = comb
		for (let i = 0; i < 1000; i++) {
			level.add(Outline('', Data({base16: (i % 256).toString(16).padStart(2, '0')})))
			level = level.m('next')
		}
		expect(shuffledOutline(comb).data().base16()).toBe(comb.data().base16())
		expect(textToOutline(sloppyText(comb), deep).data().base16()).toBe(comb.data().base16())
	})
	test('an outline goes as deep as memory allows, since every walk keeps a stack of its own: two chains ten thousand levels down write, read back, sort, and compare', () => {
		// the text form isn't here, since a line's indent grows with its depth, so the text of an outline this deep would be a hundred million spaces
		let chain = bottom => {
			let top = Outline('a')
			let o = top
			for (let i = 0; i < 10000; i++) o = o.m('a')
			o.value(Data({base16: bottom}))
			return top
		}
		let bottomOf = o => {
			while (o.length() > 0) o = o.get(0)
			return o
		}
		let o = Outline('x')
		o.add(chain('01'))
		o.add(chain('00')) // the same all the way down but the value at the bottom, and in the wrong order, so putting them in order compares ten thousand levels deep
		let d = o.data()
		let back = dataToOutline(d, {depth: 10001}) // past the default depth of 256, raised for a chain this deep
		expect(back.data().base16()).toBe(d.base16())
		expect(bottomOf(back.get(0)).value().base16()).toBe('00') // the bytes came out in order
		o.sort()
		expect(bottomOf(o.get(0)).value().base16()).toBe('00') // and sort put them in order, too
	})
	test('an outline is an object of its own, with the type Outline', () => {
		let a = Outline('a')
		let b = Outline('b')
		expect(a.type).toBe('Outline') // what add and the readers look for, to tell an outline from a name or a Data
		a.add('x')
		expect([a.length(), b.length()]).toEqual([1, 0]) // two outlines never share contents
		b.value(Data({text: 'v'}))
		expect([a.value().size(), b.value().size()]).toEqual([0, 1]) // or values
		expect(JSON.stringify(a)).toBe('{"type":"Outline"}') // json sees only the type, since what an outline holds is behind its methods
	})
})

//                    _           _                            _ _
//   __ _ _   _  ___ | |_ ___  __| |   ___ _ __   ___ ___   __| (_)_ __   __ _
//  / _` | | | |/ _ \| __/ _ \/ _` |  / _ \ '_ \ / __/ _ \ / _` | | '_ \ / _` |
// | (_| | |_| | (_) | ||  __/ (_| | |  __/ | | | (_| (_) | (_| | | | | | (_| |
//  \__, |\__,_|\___/ \__\___|\__,_|  \___|_| |_|\___\___/ \__,_|_|_| |_|\__, |
//     |_|                                                               |___/

describe.skipIf(!javascript_chosen)('quoted encoding', () => {
	test('demonstration and round trips', () => {
		expect(dataToQuoted(Data({base16: ''}))).toBe('') // no bytes at all are blank quoted encoding
		expect(quotedToData('').size()).toBe(0) // and blank quoted encoding is no bytes

		expect(quotedToData('48656c6c6f').text()).toBe('Hello')
		expect(quotedToData('48"ello"').text()).toBe('Hello') // multiple different valid encoded forms decode to the same data, unlike the encoding formats built into Data, which are all guaranteed and checked to be round-trip one-to-one
		// remaining tests use examples which happen to be round trip-able
		function f(s, q) {
			expect(dataToQuoted(Data({text: s}))).toBe(q)
			expect(quotedToData(q).text()).toBe(s)
		}

		f('hello', '"hello"') // pure text gets quoted
		f('a', '"a"')
		f(' ', '" "')

		f('A\0', '"A"00') // text with terminators
		f('AB\0', '"AB"00')
		f(`Hello\r\n`, '"Hello"0d0a') // retro Windows-style
		f('Hello\0', '"Hello"00')
		f('\tIndented', '09"Indented"')

		f('"', '22')
		f('"hello"', '22"hello"22')
		f(`The quote " character\n`, '"The quote "22" character"0a') // intentional design choice picking " because it looks like 22 ;)
	})
	test('blank describes nothing, and text that is not quoted encoding is refused', () => {
		expect(dataToQuoted(Data({base16: ''}))).toBe('') // blank is valid quoted encoding for zero bytes,
		expect(quotedToData('').size()).toBe(0) // and quotedToData returns a Data of no bytes to indicate nothing
		expect(() => dataToQuoted(null)).toThrow() // and null isn't a Data

		expect(() => quotedToData('00ff0g')).toThrow() // g is not valid base16
		expect(quotedToData('"x"00"y"00"z"').base16()).toBe('780079007a') // this is fine
		expect(() => quotedToData('"x"00"y"00"z')).toThrow() // missing a quote
		expect(() => quotedToData('x"00"y"00"z"')).toThrow()
		expect(() => quotedToData('g')).toThrow() // single non-base16 character
		expect(() => quotedToData('000')).toThrow() // odd number of base16 digits
		expect(() => quotedToData('"中文"')).toThrow() // only ASCII allowed inside quotes
		expect(() => quotedToData('"Hello\n"')).toThrow()
		expect(() => quotedToData('0D0A')).toThrow() // uppercase base16 rejected, lowercase only
		expect(() => quotedToData(5)).toThrow() // and something that isn't a string at all
	})
})

describe.skipIf(!javascript_chosen)('integers as text', () => {
	test('an integer has one text, and reads back only from it', () => {
		expect(textToInt('-1')).toBe(-1)
		expect(textToInt('0')).toBe(0)
		expect(textToInt('1')).toBe(1)
		expect(intToText(-5)).toBe('-5')
		expect(intToText(0)).toBe('0')
		expect(intToText(Number.MAX_SAFE_INTEGER)).toBe('9007199254740991')
		expect(textToInt('9007199254740991')).toBe(Number.MAX_SAFE_INTEGER)

		for (let s of ['', ' ', '05', '+5', ' 5', '5 ', '5.0', '1e3', '-0', '--5', '5abc', 'potato', '9007199254740992']) {
			expect(() => textToInt(s), s).toThrow() // everything parseInt would have been lenient about
		}
		expect(() => textToInt(5)).toThrow() // a number isn't text
		expect(() => intToText('5')).toThrow() // and text isn't a number
		expect(() => intToText(2.5)).toThrow()
	})
	test('base62 writes an integer shorter than base10', () => {
		expect(intToBase62(0)).toBe('0')
		expect(intToBase62(9)).toBe('9') // same as base10
		expect(intToBase62(10)).toBe('A')
		expect(intToBase62(15)).toBe('F') // same as base16
		expect(intToBase62(16)).toBe('G')
		expect(intToBase62(61)).toBe('z')
		expect(intToBase62(62)).toBe('10') // now base62 needs a second digit

		function c(i, b10, b62) {
			expect(intToText(i)).toBe(b10)
			expect(intToBase62(i)).toBe(b62)
			expect(base62ToInt(b62)).toBe(i) // and back
		}
		c(1716404608909, '1716404608909', 'UDX0oqz') // tick counts go from 13 characters to just 7!
		c(9999999999999, '9999999999999', '2q3Rktod') // biggest number in same base10 length
		c(Number.MAX_SAFE_INTEGER, '9007199254740991', 'fFgnDxSe7')

		for (let s of ['', '00', '01', 'a b', 'a-b', 'fFgnDxSe8', 'zzzzzzzzzzzz']) expect(() => base62ToInt(s), s).toThrow() // blank, padded, not the alphabet, and past the ceiling
		expect(() => intToBase62(-1)).toThrow()
	})
})

describe.skipIf(!javascript_chosen)('numerals', () => {
	test('asks whether text is only numerals, and takes the numerals out of text', () => {
		expect(isNumerals()).toBe(false)
		expect(isNumerals('')).toBe(false)
		expect(isNumerals('0')).toBe(true)
		expect(isNumerals('0 ')).toBe(false)

		expect(isNumerals('123', 3)).toBe(true)
		expect(isNumerals('123', 4)).toBe(false)
		expect(isNumerals('', 0)).toBe(false) // length is correct, but is numerals needs non-blank
		expect(isNumerals('١٢٣')).toBe(false) // numerals means 0 through 9, not the digits of another script
		expect(checkNumerals('012345', 6)).toBe('012345') // passes the value through
		expect(() => checkNumerals('12a')).toThrow()

		expect(takeNumerals('')).toBe('')
		expect(takeNumerals('A')).toBe('')
		expect(takeNumerals('0123456789')).toBe('0123456789')
		expect(takeNumerals(`  012345\t6789\n`)).toBe('0123456789')
		expect(takeNumerals(' 0123456789 一二三 abcdefghijklmnopqrstuvwxyz ABCDEFGHIJKLMNOPQRSTUVWXYZ .-_ 🌴? yes ')).toBe(
			'0123456789',
		)
	})
	test('the Luhn checksum', () => {
		expect(isLuhn('0')).toBe(true) // single zero passes
		expect(isLuhn('79927398713')).toBe(true) // classic test vector
		expect(isLuhn('4539578763621486')).toBe(true) // valid visa
		expect(isLuhn('5555555555554444')).toBe(true) // mastercard
		expect(isLuhn('378282246310005')).toBe(true) // don't leave home without it

		expect(isLuhn('79927398714')).toBe(false) // classic vector with bad check digit
		expect(isLuhn('4539578763621487')).toBe(false) // visa with last digit off
		expect(isLuhn('1234567812345678')).toBe(false) // random 16-digit fails

		expect(isLuhn('4539 5787 6362 1486')).toBe(false) // only numerals pass, so take the spaces out first
		expect(isLuhn('')).toBe(false)
		expect(isLuhn()).toBe(false)
	})
})

describe.skipIf(!javascript_chosen)('random and one-time codes', () => {
	test('randomBetween lands in the range, and reaches both ends of it', () => {
		function roll(low, high) {
			// test to make sure the apis are there, and sanity check them
			let seen = new Set()
			for (let i = 0; i < 400; i++) {
				let r = randomBetween(low, high)
				if (!isInt(r) || r < low || r > high) return false
				seen.add(r)
			}
			return high - low > 20 || (seen.has(low) && seen.has(high)) // a small range shows both ends in 400 rolls
		}
		expect(roll(0, 1)).toBe(true) // coin
		expect(roll(1, 6)).toBe(true) // vegas
		expect(roll(1, 20)).toBe(true) // D20
		expect(roll(13, 19)).toBe(true)
		expect(roll(0, 256)).toBe(true) // byte
		expect(roll(-3, 3)).toBe(true)
		expect(roll(0, Number.MAX_SAFE_INTEGER - 1)).toBe(true) // the widest range there is
		expect(randomBetween(7, 7)).toBe(7) // a range of one

		expect(() => randomBetween(6, 1)).toThrow() // backwards
		expect(() => randomBetween(0, 1.5)).toThrow()
		expect(() => randomBetween('1', 6)).toThrow()
		expect(() => randomBetween(-5, Number.MAX_SAFE_INTEGER)).toThrow() // too wide to count exactly
	})
	test('otpPrefix chooses a letter from the hash of text', async () => {
		expect(await otpPrefix('3IXdnF46zWIYmRb9TYFuw', 'ABCD')).toBe('A')
		expect(await otpPrefix('4195KLh3ApK74M5gFHnbJ', 'ABCD')).toBe('D')
		expect(await otpPrefix('6MIg9Bwj1ZC8wx6BLSgML', 'ABCD')).toBe('B')
		expect(prefix_alphabet.includes(await otpPrefix('3IXdnF46zWIYmRb9TYFuw', prefix_alphabet))).toBe(true)
	})
	test('otpGenerate makes a code that is easy to read and type', () => {
		// sanity check
		for (let strength of [4, 6, 8, 12]) {
			for (let i = 0; i < 50; i++) {
				let code = otpGenerate(strength)
				expect(code.length).toBe(strength) // correct length
				expect(/^\d+$/.test(code)).toBe(true) // only digits 0-9
				expect(code[0]).not.toBe('0') // no leading zero
				expect(/(\d)\1\1/.test(code)).toBe(false) // no triple digits (e.g. "111")
			}
		}
		expect(() => otpGenerate(0)).toThrow()
	})
})

describe.skipIf(!javascript_chosen)('sameText', () => {
	test('compares two secrets, and refuses a blank one', () => {
		expect(sameText('password12345', 'password12345')).toBe(true)
		expect(sameText('password12345', 'Password12345')).toBe(false) // case difference
		expect(sameText('password12345', 'password12345x')).toBe(false) // extra letter
		expect(sameText('password12345', 'password12345 ')).toBe(false) // trailing space; this is why we length prefix
		expect(sameText(' a ', ' a ')).toBe(true) // a space at either end is content
		expect(sameText('e\u0301', '\u00e9')).toBe(true) // the same character composed two ways

		expect(() => sameText('', '')).toThrow() // two missing values never match
		expect(() => sameText('a', ' ')).toThrow()
		expect(() => sameText('a', 5)).toThrow()
		checkSameText('a', 'a')
		expect(() => checkSameText('a', 'b')).toThrow()
	})
})

describe.skipIf(!javascript_chosen)('hash checks', () => {
	test('what a hash looks like in base32', async () => {
		let h = 'OJW3O2W4BCQTNLXSZPFMOTMVRSAXI354UD4HIHNQC6U35ZW3QZBA' // a real hash
		expect(isHash(h)).toBe(true)
		expect(isHash(Data({random: hash_size}).base32())).toBe(true) // and what a fresh one looks like
		expect(isHash(await hashText('example'))).toBe(true)

		expect(isHash()).toBe(false) // nothing
		expect(isHash('')).toBe(false) // blank
		expect(isHash(h.slice(1))).toBe(false) // too short
		expect(isHash(h + 'A')).toBe(false) // too long
		expect(isHash(h.toLowerCase())).toBe(false) // our base32 is uppercase only
		expect(isHash('1' + h.slice(1))).toBe(false) // base32 has no 0, 1, 8, or 9
		expect(isHash(' ' + h.slice(1))).toBe(false) // nor any space

		expect(isHash(h.slice(0, -1) + 'Q')).toBe(true) // the last character can be A or Q
		expect(isHash(h.slice(0, -1) + 'B')).toBe(false) // and nothing else, as B would set a bit past the end of the hash

		expect(checkHash(h)).toBe(h) // passes the value through
		expect(() => checkHash('not a hash')).toThrow()

		let d = await sha256(Data({random: 500})) // hash 500 random bytes, different every time we run the test
		expect(d.size()).toBe(hash_size) // 32 byte hash value, around 44 base62 characters
		expect(d.base32().length).toBe(hash_length)
	})
})

describe.skipIf(!javascript_chosen)('password', () => {
	test('passwordBits counts a password by its variety and its length', () => {
		expect(passwordBits('')).toBe(0) // nothing typed is no strength at all
		expect(passwordBits('a')).toBe(4) // one lowercase letter is one of 26, and log2(26) is 4.7, which rounds down

		expect(passwordBits('password')).toBe(37) // eight lowercase letters
		expect(passwordBits('Password')).toBe(45) // one capital widens the pool for every character
		expect(passwordBits('Password1')).toBe(53) // a numeral widens it again, and the password is one longer
		expect(passwordBits('Password1!')).toBe(62) // and so does anything that isn't a letter or a numeral
		expect(passwordBits('12345678')).toBe(26) // only numerals is a small pool

		expect(passwordBits('correct horse battery staple')).toBe(146) // length counts for more than variety
		expect(passwordBits('Tr0ub4dor&3')).toBe(68)
		expect(passwordBits('aaaaaaaaaaa')).toBe(51)
		expect(passwordBits('aaaaaaaaaaaaaa')).toBe(65)
		expect(passwordBits('🌴')).toBe(7) // a character outside the basic plane counts as two, of the pool of 12
		expect(() => passwordBits(5)).toThrow()
	})
	test('passwordHash runs PBKDF2 for the iterations it is given', async () => {
		let saltData = Data({base62: 'LjTQvbuRfidxXbw7mE0bjj'})
		let h1 = await passwordHash({passwordText: 'hi', iterations: 1000, saltData})
		let h2 = await passwordHash({passwordText: 'hi', iterations: 1001, saltData})
		expect(h1.size()).toBe(32)
		expect(h1.base32()).toBe('IRN27U5MNOFDV7ZBFHSNLJAUJFF2SMKD4O4M7ZIDLGX2CEEUXOWQ')
		expect(h2.base32()).not.toBe(h1.base32()) // one more iteration is a different hash
		expect((await passwordHash({passwordText: 'e\u0301', iterations: 1000, saltData})).base32()).toBe(
			(await passwordHash({passwordText: '\u00e9', iterations: 1000, saltData})).base32(),
		) // the same characters typed two ways are the same password
		expect((await passwordHash({passwordText: ' hi', iterations: 1000, saltData})).base32()).not.toBe(h1.base32()) // a space at the start of a password is part of the password

		await expect(passwordHash({passwordText: ' ', iterations: 1000, saltData})).rejects.toThrow() // a password with nothing in it
		await expect(passwordHash({passwordText: 'hi', iterations: 0, saltData})).rejects.toThrow()
		await expect(passwordHash({passwordText: 'hi', iterations: 1000, saltData: Data({random: 15})})).rejects.toThrow() // the salt is 16 bytes
	})
	test('canonical normalization is important when passwords might be 🇫🇷', () => {
		function b16(s) {
			// base16 without any normalization; Data normalizes to NFC
			let a = new TextEncoder().encode(s)
			return Array.from(a, b => b.toString(16).padStart(2, '0')).join('')
		}
		let e = 'é' // demonstration of accented unicode characters and different normalized forms in javascript
		let e1 = e.normalize('NFC') // the javascript string literal é is already in C form
		let e2 = e.normalize('NFD') // convert it into D form
		let e3 = e2.normalize('NFC') // round trip back to C form
		expect(e.length == 1 && e1.length == 1 && e2.length == 2 && e3.length == 1).toBe(true)
		expect(b16(e)).toBe('c3a9')
		expect(b16(e1)).toBe('c3a9')
		expect(b16(e2)).toBe('65cc81') // form D is different
		expect(b16(e3)).toBe('c3a9')
		expect(Data({text: e2}).base16()).toBe('c3a9') // and a Data brings it back to C
	})
})

describe.skipIf(!javascript_chosen)('symmetric encryption', () => {
	test('encrypts and decrypts with a new key', async () => {
		let plainText = 'hello, this is a short message'
		let keyData = await symmetricMakeKey()
		expect(keyData.size()).toBe(32) // symmetric keys are 32 bytes
		let cipherData = await encryptData(keyData, Data({text: plainText}))
		let decryptedText = (await decryptData(keyData, cipherData)).text()
		expect(decryptedText).toBe(plainText)

		let again = await encryptData(keyData, Data({text: plainText}))
		expect(again.base16()).not.toBe(cipherData.base16()) // a fresh initialization vector makes the same message different every time
		expect(cipherData.size()).toBe(12 + plainText.length + 16) // the vector, the message, and the tag that catches a changed byte

		let keyImported = Data({base62: keyData.base62()}) // taking it through base62 text
		expect((await decryptData(keyImported, cipherData)).text()).toBe(plainText)
		expect((await decryptData(keyData, await encryptData(keyData, Data({array: new Uint8Array(0)})))).size()).toBe(0) // a message of no bytes
	})
	test('decrypts premade ciphertext with a premade key, and refuses a wrong key or a changed byte', async () => {
		let key = Data({base62: 'EtVcrWWKwMRSkcOwI0GjztMltipZXlKieRXJygDiveLh'}) // import a premade key
		let p =
			"Another message, let's make this one a little bit longer. There's important stuff to keep safe in here, no doubt!"

		// test it encrypting and decrypting
		let c = await encryptData(key, Data({text: p}))
		let d = await decryptData(key, c)
		expect(d.text()).toBe(p)

		// here's some premade ciphertext, let's decrypt it as well
		let c2 = Data({
			base62:
				'9rvozTn89KacmVq0SNJB3DbRRdrJNARwr7I7szYrm17igrKdiav90UOlzTV1OgOcgnBzggjz4dzdMQ2UcwLiteSrmHWH1AHJrZH9XmRLJomhQQK33xzrRHuH9Gtbv7RIowaebie3rlxvh8Ucagz1K8Iz6r3lSI33bmlwmaqs0ANiGFZaFrAWLfxuSHlDEZ',
		})
		let d2 = await decryptData(key, c2)
		expect(d2.text()).toBe(p)

		await expect(decryptData(await symmetricMakeKey(), c2)).rejects.toThrow() // another key
		let changed = c2.clipCopy(0, c2.size()).array()
		changed[20] ^= 1
		await expect(decryptData(key, Data({array: changed}))).rejects.toThrow() // one bit of the cipher bytes
		await expect(decryptData(key, Data({array: new Uint8Array(5)}))).rejects.toThrow() // too short to hold even the vector
		await expect(encryptData(Data({random: 31}), Data({text: p}))).rejects.toThrow() // a key of the wrong size
	})
})

describe.skipIf(!javascript_chosen)('hmac', () => {
	test('signs a message with a shared secret', async () => {
		let sharedSecretData = Data({base16: 'f9b9079fa7021b0c67f26de8758cde5b02e1944dade0e9041d00e808a4b21cc7'}) // example shared secret both sides have secure
		let signature = await hmacSha256(sharedSecretData, Data({text: 'example message'}))
		expect(signature.size()).toBe(hash_size) // hmac hashes are 32 bytes
		expect(signature.base16()).toBe('1b8f8b63c8bacedebe05f030e05f325c185cb8fe771abcb07987688e823928b4')
		expect(signature.base64()).toBe('G4+LY8i6zt6+BfAw4F8yXBhcuP53GryweYdojoI5KLQ=')

		let path = '/folder1/folder2/'
		let tick = '1733765298051'
		let seed = 'gFpzqGE3YVZkpazvNC9hQ' // we're throwing in a random seed, probably unnecessarily
		let message = `path=${encodeURIComponent(path)}&tick=${tick}&seed=${seed}` // compose a query string
		expect((await hmacSha256(sharedSecretData, Data({text: message}))).base64()).toBe(
			'qDOJXeFRSZLnuI5mm+YnZ9lIBCr87y/yA7vyXxfGqTc=',
		)
	})
	test("matches the RFCs' own test cases", async () => {
		let key = Data({base16: '0b'.repeat(20)}) // RFC 2202 and RFC 4231, test case 1
		let message = Data({text: 'Hi There'})
		expect((await hmacSha1(key, message)).base16()).toBe('b617318655057264e28bc0b6fb378c8ef146be00')
		expect((await hmacSha256(key, message)).base16()).toBe(
			'b0344c61d8db38535ca8afceaf0bf12b881dc200c9833da726e9376c2e32cff7',
		)
		let jefe = Data({text: 'Jefe'}) // test case 2
		let what = Data({text: 'what do ya want for nothing?'})
		expect((await hmacSha1(jefe, what)).base16()).toBe('effcdf6ae5eb2fa2d27416d5f184df9c259a7c79')
		expect((await hmacSha256(jefe, what)).base16()).toBe(
			'5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843',
		)

		expect((await hmacSha1(key, Data({array: new Uint8Array(0)}))).size()).toBe(20) // a message of no bytes is fine
		await expect(hmacSha1(Data({array: new Uint8Array(0)}), message)).rejects.toThrow() // a secret of no bytes isn't
	})
})

describe.skipIf(!javascript_chosen)('curve', () => {
	test('sign and verify with fresh keys each run', async () => {
		let keys = await curveMakeSigningKeys()
		let trueMessage = 'here is a plaintext message to sign. file 456789, please.'
		let signatureData = await curveSign(keys.privateKey, Data({text: trueMessage}))
		expect(signatureData.size()).toBe(64) // signature is 64 bytes, around 87 base62 characters
		let signatureDataRemade = Data({base62: signatureData.base62()}) // go through text like we sent it over the wire

		expect(await curveVerify(keys.publicKey, signatureDataRemade, Data({text: trueMessage}))).toBe(true)

		let signatureDataWrong = Data({
			base16:
				'701a04a33314603371b7833301191deea5cf1d70ce93ffb0707fdb8ca400e1132351ac2e11bb12472d2992e61d3d668e5442caa620d3aaf34db61d26aeffbad9',
		})
		expect(await curveVerify(keys.publicKey, signatureDataWrong, Data({text: trueMessage}))).toBe(false) // transplanted signature

		let wrongMessage = 'here is a plaintext message to sign. file 111222, please.'
		expect(await curveVerify(keys.publicKey, signatureDataRemade, Data({text: wrongMessage}))).toBe(false) // tampered message
	})
	test("alice and bob derive the same shared secret from each other's public keys", async () => {
		let alice = await curveMakeAgreementKeys()
		let bob = await curveMakeAgreementKeys()

		let secretAlice = await curveDerive(alice.privateKey, bob.publicKey)
		let secretBob = await curveDerive(bob.privateKey, alice.publicKey)
		expect(secretAlice.base62()).toBe(secretBob.base62()) // same shared secret from both sides
		expect(secretAlice.size()).toBe(hash_size) // 32 bytes, ready to use as an AES-256 key
	})
	test('what a key looks like: a public key is 65 bytes, and a private key is 97, starting with its own public key', async () => {
		for (let keys of [await curveMakeSigningKeys(), await curveMakeAgreementKeys()]) {
			expect(keys.publicKey.size() == 65 && keys.publicKey.get(0) == 4).toBe(true) // 65 bytes: the byte 4, then x, then y
			expect(keys.privateKey.size()).toBe(97) // 97 bytes: the public key, then the secret number
			expect(keys.privateKey.clipView(0, 65).base16()).toBe(keys.publicKey.base16()) // the first 65 bytes of a private key are the public key that goes with it
		}
	})
	test('premade keys written out as bytes; these values pin the key format for any other implementation', async () => {
		let signPrivate = Data({
			base16:
				'04cfd7b9a773404a60c76636609f36d17c44ad0faaf71f622dd54ad3ab6c04540bec56eb74dcba7a2d53a87e431df9e6b4136a642e6a24b4de9cea8391252767d94f8aabd9f10e29902ce92959aa2af01c3fa467105dff97d9cdfc28d9d8d9e90c',
		})
		let signPublic = Data({
			base16:
				'04cfd7b9a773404a60c76636609f36d17c44ad0faaf71f622dd54ad3ab6c04540bec56eb74dcba7a2d53a87e431df9e6b4136a642e6a24b4de9cea8391252767d9',
		})
		let message = 'another plaintext message. file 852963, please.'
		let premade = Data({
			base62: '5pinSlkiWpC73iszJtg5QUsFKcAfxP5lQaOnzEP6MeJUWiQ7ihLRNUpKzF6QiS5Zl6OhksO9Zz9jmoMSFRXlIcQI',
		})
		let never = Data({base62: 'ZLOrDBRVT4gf5FS53He0WFNqCKp4tI2rY9fVYf5bG7ZqGQyHFjM97YCHr660soNiVvxPUuU1KkZuhUtwAia3k8'})
		expect(await curveVerify(signPublic, premade, Data({text: message}))).toBe(true) // a signature made earlier still verifies
		let live = await curveSign(signPrivate, Data({text: message}))
		expect(await curveVerify(signPublic, live, Data({text: message}))).toBe(true) // and so does one made now, which is different every time
		expect(await curveVerify(signPublic, live, Data({text: message + ' '}))).toBe(false) // but not against a message even one space longer
		expect(await curveVerify(signPublic, never, Data({text: message}))).toBe(false) // nor does a signature that was never made with this key

		let alicePrivate = Data({
			base16:
				'04562dcf12f2f081d19eca4f9daa24ef5b221de83a053a04f870f501d29284938c0abf73c6d5cf8c6380f893e997f5b2b7d7362218d3c3c0fb45e330f67804574ffbbec72a3c02e0ae17cff39f14daca047a3f7f211c04be7ad052730333c9800c',
		})
		let alicePublic = Data({
			base16:
				'04562dcf12f2f081d19eca4f9daa24ef5b221de83a053a04f870f501d29284938c0abf73c6d5cf8c6380f893e997f5b2b7d7362218d3c3c0fb45e330f67804574f',
		})
		let bobPrivate = Data({
			base16:
				'04d2d37e7a2e55053bfc92fa3e6dcd4996c9cf1c06fee164c262297d7dd2e65ab8d0b4de7d16e4572b5b1c86743f9fdee6b7bcceaba46e8d6f95f302e0a25c17a9baa886b1b23349a30c8c2747c8d6706ce499d14238d259c4b57755e08dfa662a',
		})
		let bobPublic = Data({
			base16:
				'04d2d37e7a2e55053bfc92fa3e6dcd4996c9cf1c06fee164c262297d7dd2e65ab8d0b4de7d16e4572b5b1c86743f9fdee6b7bcceaba46e8d6f95f302e0a25c17a9',
		})
		expect((await curveDerive(alicePrivate, bobPublic)).base62()).toBe('Y0N4czvmiVylHBsDiLdSMdoYiTQ394MYYLXgsgryNar8') // the known shared secret, from alice's side
		expect((await curveDerive(bobPrivate, alicePublic)).base62()).toBe('Y0N4czvmiVylHBsDiLdSMdoYiTQ394MYYLXgsgryNar8') // and from bob's
		expect((await curveDerive(alicePrivate, signPublic)).base62()).not.toBe(
			'Y0N4czvmiVylHBsDiLdSMdoYiTQ394MYYLXgsgryNar8',
		) // and with any other key, another secret

		// what the readers refuse
		let m = Data({text: message})
		await expect(curveVerify(signPublic.clipCopy(0, 64), premade, m)).rejects.toThrow() // a public key of the wrong size
		let not4 = signPublic.clipCopy(0, 65).array()
		not4[0] = 2
		await expect(curveVerify(Data({array: not4}), premade, m)).rejects.toThrow() // or not starting with the byte 4
		let off = signPublic.clipCopy(0, 65).array()
		off[64] ^= 1
		await expect(curveVerify(Data({array: off}), premade, m)).rejects.toThrow() // or a point that isn't on the curve
		await expect(curveSign(signPublic, m)).rejects.toThrow() // a public key where a private one goes
		let mixed = Bin(97) // a private key whose number doesn't produce its point: alice's point with bob's number
		mixed.add(alicePublic)
		mixed.add(bobPrivate.clipView(65, 97))
		await expect(curveDerive(mixed.data(), bobPublic)).rejects.toThrow()
		expect(await curveVerify(signPublic, premade.clipView(0, 63), m)).toBe(false) // a signature of the wrong size is just not a signature
	})
	test('alice signs an open letter that anyone can verify is from her', async () => {
		let alice = await curveMakeSigningKeys()

		let letter = 'To whom it may concern: the bridge grant is approved and construction may begin.'
		let signature = await curveSign(alice.privateKey, Data({text: letter}))

		expect(await curveVerify(alice.publicKey, signature, Data({text: letter}))).toBe(true) // anyone with alice's public key can verify

		let tampered = 'To whom it may concern: the bridge grant is denied.'
		expect(await curveVerify(alice.publicKey, signature, Data({text: tampered}))).toBe(false) // tampered letter fails
	})
	test('alice sends bob a private message; bob knows only alice could have sent it', async () => {
		let aliceSign = await curveMakeSigningKeys() // alice's signing keypair (ECDSA)
		let aliceAgree = await curveMakeAgreementKeys() // alice's key agreement keypair (ECDH)
		let bobAgree = await curveMakeAgreementKeys() // bob's key agreement keypair (ECDH)

		// alice composes and signs her message
		let message = 'Dear Bob, meet me at the library at noon.'
		let signature = await curveSign(aliceSign.privateKey, Data({text: message}))

		// alice derives the shared secret with bob and encrypts message+signature together
		let sharedKey = await curveDerive(aliceAgree.privateKey, bobAgree.publicKey)
		let letter = Outline('letter')
		letter.add(Outline('message', Data({text: message})))
		letter.add(Outline('signature', signature))
		let envelope = await encryptData(sharedKey, letter.data())

		// bob derives the same shared secret and opens the envelope
		let sharedKeyBob = await curveDerive(bobAgree.privateKey, aliceAgree.publicKey)
		let opened = dataToOutline(await decryptData(sharedKeyBob, envelope))
		expect(opened.n('message').value().text()).toBe(message) // bob reads the message

		// bob verifies alice's signature to confirm she wrote it
		expect(await curveVerify(aliceSign.publicKey, opened.n('signature').value(), opened.n('message').value())).toBe(
			true,
		)
	})
})

describe.skipIf(!javascript_chosen)('totp', () => {
	test('asks about a secret and a code', () => {
		expect(checkTotpSecret('X7C25WC6CUCF77BO7BOCVUHAZ553UKYA')).toBe('X7C25WC6CUCF77BO7BOCVUHAZ553UKYA')
		expect(checkTotpCode('012345')).toBe('012345') // sanity check that these don't throw
		expect(isTotpSecret(Data({random: totp_constants.secret_size}).base32())).toBe(true) // any 20 bytes
		expect(isTotpSecret(Data({random: 19}).base32())).toBe(false)
		expect(isTotpSecret(Data({random: 21}).base32())).toBe(false)
		expect(isTotpSecret('x7c25wc6cucf77bo7bocvuhaz553ukya')).toBe(false) // our base32 is uppercase only
		expect(isTotpSecret()).toBe(false)
		expect(isTotpCode('12345')).toBe(false)
		expect(isTotpCode('1234567')).toBe(false)
		expect(isTotpCode('12345a')).toBe(false)
		expect(isTotpCode(123456)).toBe(false) // a code is text, since it can start 0
		expect(() => checkTotpSecret('nope')).toThrow()
		expect(() => checkTotpCode('nope')).toThrow()
	})
	test('enroll: URI formatting, identifier, all fields', async () => {
		let enrollment = await totpEnroll({
			secret: Data({base32: 'SA4HLDKMWX7O5EQSMP737UQMW6HUEQHR'}),
			account: 'Alice',
			brand: 'ExampleSite',
			label: true,
		})
		expect(enrollment.secret).toBe('SA4HLDKMWX7O5EQSMP737UQMW6HUEQHR')
		expect(enrollment.identifier).toBe('g3')
		expect(enrollment.title).toBe('ExampleSite: Alice [g3]')
		expect(enrollment.uri).toBe(
			'otpauth://totp/ExampleSite%3AAlice%20%5Bg3%5D?secret=SA4HLDKMWX7O5EQSMP737UQMW6HUEQHR&algorithm=SHA1&digits=6&period=30&issuer=ExampleSite',
		)

		// enroll: special characters in account get correctly URI-encoded
		let e2 = await totpEnroll({
			secret: Data({base32: 'CODR6DBT7Q67CPU62ELIYOBH5MND2CUN'}),
			account: 'alice@gmail.com',
			brand: 'myapp.io',
			label: true,
		})
		expect(e2.identifier).toBe('w3')
		expect(e2.uri).toBe(
			'otpauth://totp/myapp.io%3Aalice%40gmail.com%20%5Bw3%5D?secret=CODR6DBT7Q67CPU62ELIYOBH5MND2CUN&algorithm=SHA1&digits=6&period=30&issuer=myapp.io',
		)

		// enroll: random secret path produces well-shaped URI
		let e3 = await totpEnroll({account: '@alice.jones', brand: 'examplesite.com'})
		expect(e3.uri.startsWith('otpauth://totp/examplesite.com%3A%40alice.jones?secret=')).toBe(true)
		expect(e3.uri.endsWith('&algorithm=SHA1&digits=6&period=30&issuer=examplesite.com')).toBe(true)
		expect(isTotpSecret(e3.secret)).toBe(true)
		expect(e3.title).toBe('examplesite.com: @alice.jones') // without label, the identifier stays out of what the app shows
		expect(await totpIdentifier({secret: Data({base32: 'SA4HLDKMWX7O5EQSMP737UQMW6HUEQHR'})})).toBe('g3')

		await expect(totpEnroll({account: '', brand: 'examplesite.com'})).rejects.toThrow() // a brand and an account are required
		await expect(totpEnroll({account: 'Alice', brand: ' '})).rejects.toThrow()
		await expect(totpEnroll({account: 'Alice', brand: 'ExampleSite', secret: Data({random: 10})})).rejects.toThrow() // a secret is 20 bytes
	})
	test('generate and validate', async () => {
		// RFC 6238 Appendix B test vectors for generate
		let rfc = Data({text: '12345678901234567890'})
		expect(await totpGenerate({secret: rfc, now: 59000})).toBe('287082')
		expect(await totpGenerate({secret: rfc, now: 1111111109000})).toBe('081804')
		expect(await totpGenerate({secret: rfc, now: 1111111111000})).toBe('050471')
		expect(await totpGenerate({secret: rfc, now: 1234567890000})).toBe('005924')
		expect(await totpGenerate({secret: rfc, now: 2000000000000})).toBe('279037')
		expect(await totpGenerate({secret: rfc, now: 20000000000000})).toBe('353130') // the year 2603, where the count of periods still fits in 32 bits

		// generate: same code within a period, different code across period boundaries
		let secret = Data({base32: 'AKXFF73AHHKW2WREOTTXIGCFAXFQV4QP'})
		let t = 1756593477167
		expect(await totpGenerate({secret, now: t})).toBe('585017')
		expect(await totpGenerate({secret, now: t + 1 * Time.second})).toBe('585017')
		expect(await totpGenerate({secret, now: t + 30 * Time.second})).toBe('691316')
		expect(await totpGenerate({secret, now: t + 60 * Time.second})).toBe('546345')
		expect(await totpGenerate({secret, now: t + 90 * Time.second})).toBe('857364')

		// validate: window accepts ±1 period, rejects ±2
		let code = '585017'
		expect(await totpValidate({secret, code, now: t - 60 * Time.second})).toBe(false)
		expect(await totpValidate({secret, code, now: t - 30 * Time.second})).toBe(true)
		expect(await totpValidate({secret, code, now: t})).toBe(true)
		expect(await totpValidate({secret, code, now: t + 30 * Time.second})).toBe(true)
		expect(await totpValidate({secret, code, now: t + 60 * Time.second})).toBe(false)

		expect(await totpValidate({secret, code: 'nope', now: t})).toBe(false) // a code that isn't one is just wrong
		expect(await totpValidate({secret, code: 585017, now: t})).toBe(false) // and a code is text, never a number
		expect(await totpValidate({secret: rfc, code: await totpGenerate({secret: rfc, now: 0}), now: 0})).toBe(true) // the first period of 1970 has none before it
		await expect(totpValidate({secret, code})).rejects.toThrow() // the time is required
		await expect(totpGenerate({secret, now: -1})).rejects.toThrow()
	})
})

describe.skipIf(!javascript_chosen)('hash cash', () => {
	test('a fixed nonce always mines the same ticket, so these values pin the format for any other implementation', async () => {
		let settings = {pepper: 'Fuji', difficulty: 6, quantity: 4} // easy puzzles, so mining takes a few hundred tries rather than seconds
		let now = 1763757228065
		let nonce = Data({base16: '000102030405060708090a0b0c0d0e0f'})
		let ticket = await hashCashSolve({...settings, nonce, now})
		expect(ticket).toBe('Fuji.11421lI50jS82IdB31rE3l.1763757228065.6.4.114.65.62.56') // the header's five parts, then the smallest solution to each of the four puzzles

		async function valid(ticket, different) {
			return await hashCashValidate({ticket, now, spent: new Set(), ...settings, ...different}) // validate with a fresh box, and one thing different
		}
		expect(await valid(ticket)).toBe(true) // the happy path

		expect(await valid(ticket, {pepper: 'Kita'})).toBe(false) // a server asking for anything different turns the ticket away: another pepper
		expect(await valid(ticket, {difficulty: 7})).toBe(false) // harder puzzles
		expect(await valid(ticket, {quantity: 5})).toBe(false) // more of them
		expect(await valid(ticket, {quantity: 3})).toBe(false) // or fewer, so a ticket can't be trimmed either
		expect(await valid(ticket, {size: 32})).toBe(false) // or a longer nonce

		expect(await valid(ticket, {now: now + Time.minute})).toBe(true) // the time in a ticket can be a minute behind the server's clock
		expect(await valid(ticket, {now: now + Time.minute + 1})).toBe(false) // but no older
		expect(await valid(ticket, {now: now - Time.minute})).toBe(true) // or a minute ahead, for a page whose clock runs fast
		expect(await valid(ticket, {now: now - Time.minute - 1})).toBe(false)

		expect(await valid(ticket.replace('.114.65.', '.115.65.'))).toBe(false) // a wrong solution to the first puzzle
		expect(await valid(ticket.replace('.114.65.', '.65.114.'))).toBe(false) // and two right solutions in each other's places, since each only wins its own puzzle
		expect(await valid(ticket.replace('1763757228065', '1763757228066'))).toBe(false) // and a ticket moved to another time, as the time is in what every puzzle hashes

		let spent = new Set() // now one box across several tickets, the way a server keeps it
		expect(await hashCashValidate({ticket, now, spent, ...settings})).toBe(true)
		expect(spent.has('11421lI50jS82IdB31rE3l')).toBe(true) // accepting a ticket leaves its nonce in the box
		expect(await hashCashValidate({ticket, now, spent, ...settings})).toBe(false) // so the same ticket can't be spent twice
		let spent2 = new Set()
		expect(await hashCashValidate({ticket: ticket.replace('.114.65.', '.115.65.'), now, spent: spent2, ...settings}))
			.toBe(false)
		expect(spent2.size).toBe(0) // and a ticket that fails leaves nothing behind
		let spent3 = new Set() // The same ticket arrives twice at once, both checks under way before either finishes.
		let both = await Promise.all([
			hashCashValidate({ticket, now, spent: spent3, ...settings}),
			hashCashValidate({ticket, now, spent: spent3, ...settings}),
		])
		expect(both.filter(Boolean).length).toBe(1) // And it's still spent only once.

		await expect(hashCashValidate({ticket, spent: new Set(), ...settings})).rejects.toThrow() // the time is required, since a missing one would compare as never expired
	})
	test('mine a ticket with a fresh random nonce, as a page would', async () => {
		let now = Date.now()
		let {ticket, duration} = await hashCashMine({now, difficulty: 4, quantity: 3}) // very easy, a few dozen tries
		expect(ticket.split('.').length).toBe(5 + 3)
		expect(duration >= 0).toBe(true)
		expect(await hashCashValidate({ticket, now, spent: new Set(), difficulty: 4, quantity: 3})).toBe(true)
		expect(await hashCashValidate({ticket, now, spent: new Set()})).toBe(false) // but it's nowhere near what the default settings ask
		await expect(hashCashMine({now, pepper: 'a.b', difficulty: 4, quantity: 3})).rejects.toThrow() // a period would look like the end of the pepper
	})
})

describe.skipIf(!javascript_chosen)('mulberry', () => {
	test('makes the same random-looking bytes from the same seed, every time', () => {
		let d = mulberryData({seed: 12345, size: 10})
		expect(d.size()).toBe(10)
		expect(d.base16()).toBe(mulberryData({seed: 12345, size: 10}).base16())
		expect(mulberryData({seed: 12345, size: 6}).base16()).toBe(d.clipView(0, 6).base16()) // a shorter one is the start of a longer one
		expect(mulberryData({seed: 12346, size: 10}).base16()).not.toBe(d.base16())
		expect(mulberryData({seed: 0, size: 0}).size()).toBe(0)
		expect(() => mulberryData({seed: -1, size: 4})).toThrow()
	})
})

//           _ _ _   _
//   ___  __| (_) |_(_) ___  _ __  ___
//  / _ \/ _` | | __| |/ _ \| '_ \/ __|
// |  __/ (_| | | |_| | (_) | | | \__ \
//  \___|\__,_|_|\__|_|\___/|_| |_|___/
//

// the javascript edition in-process alongside the python, rust, and go drivers, so one test body runs against all four
describe('editions', () => {
	let editions
	beforeAll(async () => {
		editions = await startEditions()
	}, 180_000) // the first run compiles the rust and go drivers
	afterAll(() => stopEditions(editions))

	describe('vectors, every edition', () => {
		for (let c of vector_cases) {
			test(describeVector(c), async () => {
				for (let [name, e] of Object.entries(editions)) {
					if (c.throws) await expectRefused(e[c.function](...c.input), name)
					else expect(await e[c.function](...c.input), name).toEqual(c.output)
				}
			})
		}
	})

	// random bytes can't be pinned by a vector either, past their size; this checks that every edition's are new each time
	describe('random Data, every edition', () => {
		test('is as many bytes as asked for, and never repeats', async () => {
			for (let [name, e] of Object.entries(editions)) {
				let seen = new Set()
				for (let i = 0; i < 100; i++) {
					let s = await e.Data({random: 16}, 'base16')
					expect(s, name).toMatch(/^[0-9a-f]{32}$/)
					expect(seen.has(s), name).toBe(false)
					seen.add(s)
				}
			}
		})
	})

	// a fraction of a millisecond, and a boolean, are values only javascript and python can hand over, since rust and go take whole numbers by their types; so these can't be vectors
	let doubles = ['javascript', 'python'].filter(name => chosen_editions.includes(name)) // of those two, the ones this run drives
	describe.skipIf(doubles.length == 0)('say functions, the editions that take a double', () => {
		test('drop a fraction of a millisecond, and refuse a boolean', async () => {
			for (let name of doubles) {
				let e = editions[name]
				expect(await e.sayTick(1344230277300.7, 'ss.ttt'), name).toBe('57.300') // down to the millisecond the moment falls in
				expect(await e.sayDuration(-1500.9, '#.###s'), name).toBe('-1.500s') // toward zero, so the sign stays with the size
				expect(await e.sayDuration(-0.5, '#s'), name).toBe('0s') // and a negative that rounds to zero has no sign
				expect(await e.sayTimeRace(1234.5), name).toBe(`0'01"234`)
				await expectRefused(e.sayTick(-0.5, 'YYYY'), name) // half a millisecond before 1970 is not a tick
				await expectRefused(e.sayTick(true, 'YYYY'), name) // a boolean is not a number, though python's bool is an int
				await expectRefused(e.sayDuration(true, '#s'), name)
				expect(await e.isInt(true), name).toBe(false)
				expect(await e.isInt(1.5), name).toBe(false) // isInt stays strict, since it asks about an integer to carry, not one to say
				expect(await e.isInt0(true), name).toBe(false) // and so do the two narrower ranges
				expect(await e.isInt1(1.5), name).toBe(false)
				await expectRefused(e.saySize4(true), name) // and saySize4 refuses a boolean along with the fraction the vectors pin, since a fraction of a millisecond is a clock's real precision, while a fraction of a byte is a mistake
			}
		})
	})

	// the vectors stay within the integer ceiling, so the refusals just past it are scripted; 2^53 is the one integer past the ceiling a double still holds exactly, so every edition reads it the same
	describe('the integer ceiling, every edition', () => {
		test('is refused one past it, either way', async () => {
			let past = 2 ** 53
			for (let [name, e] of Object.entries(editions)) {
				expect(await e.isInt(past), name).toBe(false)
				expect(await e.isInt(-past), name).toBe(false)
				expect(await e.isInt0(past), name).toBe(false)
				expect(await e.isInt1(past), name).toBe(false)
				await expectRefused(e.checkInt0(past), name)
				await expectRefused(e.checkInt1(past), name)
				await expectRefused(e.checkInt(past), name)
				await expectRefused(e.checkInt(-past), name)
				await expectRefused(e.sayDuration(past, '# seconds'), name)
				await expectRefused(e.sayDuration(-past, '# seconds'), name)
				await expectRefused(e.sayTimeRemaining(past), name)
				await expectRefused(e.sayTimeRemainingCoarse(-past), name)
				await expectRefused(e.sayTimeRace(past), name)
			}
		})
	})

	// Tag is random, so the vectors can't pin it; these scripted tests check what every edition's tags have in common
	// what draws from the random source can't be a vector, so these are scripted: each edition makes something, and every edition checks it
	describe('random numbers and one-time codes, every edition', () => {
		test('randomBetween lands in the range, reaches both ends of it, and refuses a range that is backwards', async () => {
			for (let [name, e] of Object.entries(editions)) {
				for (let [low, high] of [[0, 1], [1, 6], [-3, 3]]) {
					let seen = new Set()
					for (let i = 0; i < 200; i++) {
						let r = await e.randomBetween(low, high)
						expect(Number.isSafeInteger(r) && r >= low && r <= high, name).toBe(true)
						seen.add(r)
					}
					expect(seen.has(low) && seen.has(high), name).toBe(true)
				}
				expect(await e.randomBetween(7, 7), name).toBe(7) // a range of one
				let wide = await e.randomBetween(0, 9007199254740990) // the widest range there is
				expect(Number.isSafeInteger(wide) && wide >= 0, name).toBe(true)
				await expectRefused(e.randomBetween(6, 1), name)
				await expectRefused(e.randomBetween(-5, 9007199254740991), name) // too wide to count exactly
			}
		})
		test('otpGenerate makes numerals that never start 0 and never repeat three in a row', async () => {
			for (let [name, e] of Object.entries(editions)) {
				for (let strength of [1, 4, 6, 12]) {
					for (let i = 0; i < 40; i++) {
						let code = await e.otpGenerate(strength)
						expect(code, name).toMatch(/^[0-9]+$/)
						expect(code.length, name).toBe(strength)
						expect(code[0], name).not.toBe('0')
						expect(/(\d)\1\1/.test(code), name).toBe(false)
					}
				}
				await expectRefused(e.otpGenerate(0), name)
			}
		})
	})
	describe('encryption and signing, every edition', () => {
		let message = {base16: '68656c6c6f2c2074686973206973206120736861726564206d657373616765'} // "hello, this is a shared message"
		test('what any edition encrypts, every edition decrypts', async () => {
			for (let [maker, m] of Object.entries(editions)) {
				let key = await m.symmetricMakeKey()
				expect(key.base16.length, maker).toBe(64) // 32 bytes
				let cipher = await m.encryptData(key, message)
				let again = await m.encryptData(key, message)
				expect(cipher.base16.length, maker).toBe(2 * (12 + 31 + 16)) // the vector, the message, and the tag
				expect(again.base16, maker).not.toBe(cipher.base16) // a fresh vector every time
				for (let [reader, r] of Object.entries(editions)) {
					expect(await r.decryptData(key, cipher), `${maker} to ${reader}`).toEqual(message)
				}
			}
		})
		test('what any edition signs, every edition verifies', async () => {
			let other = {base16: '68656c6c6f'}
			for (let [maker, m] of Object.entries(editions)) {
				let keys = await m.curveMakeSigningKeys()
				expect(keys.publicKey.base16.length, maker).toBe(130) // 65 bytes
				expect(keys.publicKey.base16.slice(0, 2), maker).toBe('04')
				expect(keys.privateKey.base16.length, maker).toBe(194) // 97 bytes
				expect(keys.privateKey.base16.slice(0, 130), maker).toBe(keys.publicKey.base16) // a private key starts with its own public key
				let signature = await m.curveSign(keys.privateKey, message)
				expect(signature.base16.length, maker).toBe(128) // 64 bytes
				for (let [reader, r] of Object.entries(editions)) {
					expect(await r.curveVerify(keys.publicKey, signature, message), `${maker} to ${reader}`).toBe(true)
					expect(await r.curveVerify(keys.publicKey, signature, other), `${maker} to ${reader}`).toBe(false)
				}
			}
		})
		test('any two editions derive the same shared secret', async () => {
			let pairs = {}
			for (let [name, e] of Object.entries(editions)) pairs[name] = await e.curveMakeAgreementKeys()
			for (let [a, ea] of Object.entries(editions)) {
				for (let [b, eb] of Object.entries(editions)) {
					let fromA = await ea.curveDerive(pairs[a].privateKey, pairs[b].publicKey)
					let fromB = await eb.curveDerive(pairs[b].privateKey, pairs[a].publicKey)
					expect(fromA.base16.length, `${a} and ${b}`).toBe(64) // 32 bytes
					expect(fromA, `${a} and ${b}`).toEqual(fromB)
				}
			}
		})
	})
	describe('totp and hash cash, every edition', () => {
		test('totpEnroll makes a new secret when it is not handed one', async () => {
			for (let [name, e] of Object.entries(editions)) {
				let enrollment = await e.totpEnroll('examplesite.com', '@alice.jones', null, false)
				expect(enrollment.uri.startsWith('otpauth://totp/examplesite.com%3A%40alice.jones?secret='), name).toBe(true)
				expect(enrollment.uri.endsWith('&algorithm=SHA1&digits=6&period=30&issuer=examplesite.com'), name).toBe(true)
				expect(enrollment.title, name).toBe('examplesite.com: @alice.jones')
				expect(enrollment.identifier, name).toMatch(/^[a-z][0-9]$/)
				for (let [reader, r] of Object.entries(editions)) {
					expect(await r.isTotpSecret(enrollment.secret), `${name} to ${reader}`).toBe(true)
				}
				let another = await e.totpEnroll('examplesite.com', '@alice.jones', null, false)
				expect(another.secret, name).not.toBe(enrollment.secret)
			}
		})
		test('a ticket any edition mines, every edition accepts, once', async () => {
			let settings = {pepper: 'Fuji', size: 16, difficulty: 4, quantity: 3, expiration: 60000} // very easy, a few dozen tries
			let now = 1763757228065
			for (let [miner, m] of Object.entries(editions)) {
				let {ticket, duration} = await m.hashCashMine(now, settings)
				expect(ticket.split('.').length, miner).toBe(5 + 3)
				expect(Number.isSafeInteger(duration) && duration >= 0, miner).toBe(true)
				let nonce = ticket.split('.')[1]
				for (let [server, s] of Object.entries(editions)) {
					expect(await s.hashCashValidate(ticket, now, [], settings), `${miner} to ${server}`).toEqual({
						valid: true,
						spent: [nonce],
					})
					expect(await s.hashCashValidate(ticket, now, [nonce], settings), `${miner} to ${server}`).toEqual({
						valid: false,
						spent: [nonce],
					})
				}
			}
		})
	})
	describe('Tag, every edition', () => {
		test('is 21 letters and numerals, and never repeats', async () => {
			for (let [name, e] of Object.entries(editions)) {
				let seen = new Set()
				for (let i = 0; i < 100; i++) {
					let t = await e.Tag()
					expect(t, name).toMatch(/^[0-9A-Za-z]{21}$/)
					expect(seen.has(t), name).toBe(false)
					seen.add(t)
				}
			}
		})
		test('a tag from any edition validates in every edition', async () => {
			for (let [maker, m] of Object.entries(editions)) {
				let t = await m.Tag()
				for (let [checker, c] of Object.entries(editions)) {
					let pair = `${maker} made it, ${checker} checked it`
					expect(await c.isTag(t), pair).toBe(true)
					expect(await c.checkTag(t), pair).toBe(t)
				}
			}
		})
	})
})

//   __
//  / _|_   _ ________
// | |_| | | |_  /_  /
// |  _| |_| |/ / / /
// |_|  \__,_/___/___|
//

// fuzz tests draw random inputs as fast as the workstation allows for a set number of seconds, so they stay out of the deterministic suite above; set ERGO_FUZZ to a number of seconds to run them, like ERGO_FUZZ=4 pnpm fuzz, which also shows the counts they reached
const fuzz_seconds = Number(process.env.ERGO_FUZZ) || 0

// centers and radii from the tick's original fuzz test: a broad sweep of decades, leap day, each unit boundary at a narrow and then a wide aperture, and the two edges of the range
const fuzz_centers = [
	['2005', 30 * Time.year],
	['2000feb29', 3 * Time.day],
	['2000', Time.hour],
	['2000mar', Time.hour],
	['2000jan1.12', 6 * Time.hour],
	['2000jan1.1230', 30 * Time.minute],
	['2000jan1.1230.30000', 30 * Time.second],
	['2000', 15 * Time.day],
	['2000mar', 15 * Time.day],
	['2000jan1.12', 15 * Time.day],
	['2000jan1.1230', 12 * Time.hour],
	['2000jan1.1230.30000', 30 * Time.minute],
	['1970', Time.day],
	['9999dec31', Time.day],
]
const tick_max = textToTick('9999dec31.2359.59999') // the ceiling, so a tick drawn near an edge center stays a tick
const every_field = 'Dddd YYYY-MM-DD hh12:mm:ss.ttt AA' // a template that says every field of a tick, the weekday among them

// a random tick within the radius of a center, clamped to the range of ticks
function randomTick(center, radius) {
	let t = center + Math.floor(Math.random() * (2 * radius + 1)) - radius
	return Math.min(Math.max(t, 0), tick_max)
}

// a random span of milliseconds from zero to the integer ceiling, as often small as large, and as often negative
function randomSpan() {
	let size = Math.min(Math.floor(10 ** (Math.random() * 16)) - 1, Number.MAX_SAFE_INTEGER)
	return Math.random() < 0.5 ? -size : size
}
// the pieces random templates are made of, in groups: the # and its fractions, twice, so most templates hold several; whitespace unicode counts, and three characters it doesn't that a platform's own idea of whitespace might; unit words in each spelling and a mix; and other text, with the long s and the kelvin sign, which a match blind to case would take for s and k
const duration_marks = ['#', '#', '.', '#.#', '#.##', '#.###']
const duration_pieces = [
	duration_marks,
	duration_marks,
	[...' \t\n\u00a0\u202f\u3000\u0085\ufeff\u200b\u001c'],
	'y yrs mo Mo MO mos m M min Mins MINUTES w wks'.split(' '),
	'd days Days DAYS h hr hours hOURS s S sec secs seconds'.split(' '),
	['x', ' and ', ' ago', 'é', '三', '🙂', 'ſ', '\u212a', '$&'],
]
// and for a tick: every tag, the letters and numerals tags are made of, and other text
const tick_pieces = [
	'YYYY MMMM Mmmm mmmm MMM Mmm mmm MM M'.split(' '),
	'DDDD Dddd dddd DDD Ddd ddd DD D'.split(' '),
	'hh12 hh24 h12 h24 mm ss ttt tt t AA aa A a'.split(' '),
	'Y m d dd h hh 1 2 4 s T Z'.split(' '),
	[...' :-.,é三🙂', '$&'],
]
// one of the things in a list, at random
function pick(a) {
	return a[Math.floor(Math.random() * a.length)]
}
// a random template of one to twelve pieces, each from a group picked first, so a short group turns up as often as a long one
function randomTemplate(groups) {
	let template = ''
	let length = 1 + Math.floor(Math.random() * 12)
	for (let i = 0; i < length; i++) template += pick(pick(groups))
	return template
}

// a random length, mostly short to land near the 64-byte blocks of the SHA hashes, sometimes long enough to cross several of BLAKE3's 1024-byte chunks
function randomLength() {
	let r = Math.random()
	if (r < 0.5) return Math.floor(Math.random() * 200)
	if (r < 0.8) return Math.floor(Math.random() * 3000)
	return Math.floor(Math.random() * 20000)
}
// data cut into one to four pieces at random places, where a piece is empty when two cuts land together or at an end, and empty data is sometimes no pieces at all
function randomPieces(data) {
	let cuts = Array.from({length: Math.floor(Math.random() * 4)}, () => Math.floor(Math.random() * (data.size() + 1)))
		.sort((a, b) => a - b)
	let pieces = []
	let start = 0
	for (let cut of [...cuts, data.size()]) {
		pieces.push(data.clipView(start, cut))
		start = cut
	}
	if (data.size() == 0 && Math.random() < 0.5) return [] // sometimes no pieces at all, which is also the empty input
	return pieces
}

// the characters random text is made of: all 25 of unicode's whitespace characters, the near misses some platform's own trim takes off or that look like whitespace, and a few plain ones, so random text lands on every place the four editions could disagree
// dprint-ignore
const text_pieces = [
	0x09, 0x0a, 0x0b, 0x0c, 0x0d, 0x20, 0x85, 0xa0, 0x1680,
	0x2000, 0x2001, 0x2002, 0x2003, 0x2004, 0x2005, 0x2006, 0x2007,
	0x2008, 0x2009, 0x200a, 0x2028, 0x2029, 0x202f, 0x205f, 0x3000, // unicode's whitespace
	0xfeff, 0x200b, 0x180e, 0x2060, 0x1c, 0x1d, 0x1e, 0x1f, // near misses, none of them on unicode's list
	0x61, 0x62, 0x3d, 0x301, 0x1f600, // a, b, an equals sign, a combining accent, and an emoji outside the basic plane
].map(c => String.fromCodePoint(c))
// a random text of up to some pieces from text_pieces
function randomText(pieces) {
	let s = ''
	for (let i = Math.floor(Math.random() * (pieces + 1)); i > 0; i--) s += pick(text_pieces)
	return s
}

// the names random outlines take, a few of them, blank most of all, so siblings share names and ties come up
const outline_names = ['', '', '', 'a', 'a', 'b', 'ab', 'a0', 'z9']
// and the values, as base16: none most of all, and ones that tie, that begin one another, and that are the characters quoted encoding treats with care, a quote, a space, and a number sign
const outline_values = ['', '', '', '00', '01', '61', '6161', '22', '20', '23']
// and the characters of a value that reads as text, with the ones a text outline treats with care
const outline_characters = [...'ab:# "\t\n']
// a random value: often one from the list above, sometimes text, sometimes random bytes
function randomValue() {
	let r = Math.random()
	if (r < 0.6) return Data({base16: pick(outline_values)})
	if (r < 0.8) {
		let s = ''
		for (let i = Math.floor(Math.random() * 12); i > 0; i--) s += pick(outline_characters)
		return Data({text: s})
	}
	return Data({random: Math.floor(Math.random() * 40)})
}
// a random outline, its contents nested down at most depth levels
function randomOutline(depth) {
	let o = Outline(pick(outline_names), randomValue())
	if (depth > 0) {
		for (let i = Math.floor(Math.random() * 5); i > 0; i--) {
			o.add(randomOutline(depth - 1 - Math.floor(Math.random() * 2)))
		}
	}
	return o
}
// an outline as plain json, in the order it holds its contents, to compare two outlines, or one before and after
function outlineShape(o) {
	let contents = []
	for (let i = 0; i < o.length(); i++) contents.push(outlineShape(o.get(i)))
	return JSON.stringify([o.name(), o.value().base16(), contents])
}
// the indexes 0 through n - 1 in a random order
function shuffledIndexes(n) {
	let a = Array.from({length: n}, (_, i) => i)
	for (let i = a.length - 1; i > 0; i--) {
		let j = Math.floor(Math.random() * (i + 1))
		;[a[i], a[j]] = [a[j], a[i]]
	}
	return a
}
// a copy of an outline with its contents in a random order at every level
function shuffledOutline(o) {
	let copy = Outline(o.name(), o.value())
	for (let i of shuffledIndexes(o.length())) copy.add(shuffledOutline(o.get(i)))
	return copy
}
// a value in quoted encoding a person might write instead: as the writer writes it, as base16 alone, or with quotable bytes quoted one at a time, or not
function sloppyQuoted(d) {
	let r = Math.random()
	if (r < 0.4) return dataToQuoted(d)
	if (r < 0.7) return d.base16()
	let s = ''
	for (let b of d.array()) {
		let quotable = b >= 0x20 && b <= 0x7e && b != 0x22
		if (quotable && Math.random() < 0.5) s += '"' + String.fromCharCode(b) + '"'
		else s += b.toString(16).padStart(2, '0')
	}
	return s
}
// an outline as text the way a person might write it by hand: contents in any order, any indent, any quoting, trailing whitespace and comments, blank lines, and either line ending
function sloppyText(o) {
	let s = ''
	let walk = (o, indent) => {
		s += indent + o.name() + ':' + sloppyQuoted(o.value())
		s += pick(['', '', ' ', '\t', ' #note', '#', ' # "quoted" #more', '\t#\u2028\r'])
		s += pick(['\n', '\r\n'])
		if (Math.random() < 0.1) s += pick(['', '  ', '\t', '\u3000']) + '\n' // a blank line, of nothing or of whitespace
		if (Math.random() < 0.1) s += pick(['', ' ', '\t', indent]) + pick(['#', '# a note', '#x:"commented out"']) + '\n' // a line that's only a comment, at any indent
		let unit = pick(['  ', '    ', '\t', ' ', ' \t']) // each parent picks the indent its own contents share
		for (let i of shuffledIndexes(o.length())) walk(o.get(i), indent + unit)
	}
	walk(o, '')
	return s
}
// a copy of some bytes with one thing changed: a byte replaced, inserted, or deleted, or the end cut off
function mutatedData(d) {
	let a = Array.from(d.array())
	let i = Math.floor(Math.random() * (a.length + 1))
	let b = pick([Math.floor(Math.random() * 256), pick([0x00, 0x01, 0x30, 0x61, 0x62, 0x80])])
	let r = Math.random()
	if (r < 0.4 && a.length > 0) a[Math.min(i, a.length - 1)] = b
	else if (r < 0.6) a.splice(i, 0, b)
	else if (r < 0.8 && a.length > 0) a.splice(Math.min(i, a.length - 1), 1)
	else a = a.slice(0, i)
	return Data({array: new Uint8Array(a)})
}
// an outline as the protocol carries it, {name, value, contents}, in the order it holds its contents, to hand to an edition or compare with one's answer
function outlineTree(o) {
	let contents = []
	for (let i = 0; i < o.length(); i++) contents.push(outlineTree(o.get(i)))
	return {name: o.name(), value: {base16: o.value().base16()}, contents}
}
// what an edition answers, or that it refused, without what it said, since each edition words a refusal its own way; an unknown function refuses everything, so it isn't a refusal here
async function answerOrRefusal(f) {
	try {
		return {answer: await f()}
	} catch (e) {
		if (/unknown function: /.test(e.message)) throw e
		return {refused: true}
	}
}
// and a copy of some text with one character replaced, inserted, or deleted, from the characters a text outline cares about
function mutatedText(s) {
	let i = Math.floor(Math.random() * (s.length + 1))
	let c = pick([...'a:" \t#\n0A\r', '\u00a0'])
	let r = Math.random()
	if (r < 0.4) return s.slice(0, i) + c + s.slice(i + 1)
	if (r < 0.7) return s.slice(0, i) + c + s.slice(i)
	return s.slice(0, i) + s.slice(i + 1)
}

describe.skipIf(!fuzz_seconds)('fuzz', () => {
	describe.skipIf(!javascript_chosen)('slow on purpose, javascript alone', () => {
		test('passwordHash at full strength, millions of iterations', async () => {
			let saltData = Data({base62: 'LjTQvbuRfidxXbw7mE0bjj'})
			async function f(expected, cycles, passwordText) {
				let t = Date.now()
				let h = await passwordHash({passwordText, iterations: cycles * 100_000, saltData})
				expect(h.base32()).toBe(expected)
				console.log(`password hashing ${cycles * 100_000} iterations took ${Date.now() - t}ms`) // we target 500, but it's faster, ~400 in node, ~333 in chrome
			}
			await f('EXTNMFVLHQJCEFFJHVKDXPUGBSOO4HDQXUHHKMHSB6WKX2PR2CIQ', 39, 'hi')
			await f('ALEXKRISVXSK5LCNJFA6PWE3JHDNDZGFC6X557ZJEV6WS7TY2M3Q', 40, 'hi')
			await f('GIFGRZYZW4PUMPQUH2REIARET34PDCUTGFLIAFKQ7BG3ZJW4OFFQ', 41, 'hi')
			await f('XRTVTGXEBX5TRTPQVCCUJE6SM7WOQ2XH3A5X72TJHKOR5GOVTZQA', 42, 'hi') // seemingly, easter eggs abound 🥚
		}, 60 * Time.second)
		test('hash cash, one ticket to the default settings', async () => {
			let now = Date.now() // outside this demonstration, the page and server clocks won't be synchronized, of course
			let spent = new Set() // the server's box of nonces from tickets it has taken, for best effort prevention of double-spends
			let {ticket, duration} = await hashCashMine({now}) // page must do work to make a winning ticket to the server's stated requirements
			expect(await hashCashValidate({ticket, now, spent})).toBe(true)
			expect(await hashCashValidate({ticket, now, spent})).toBe(false) // the same ticket a second time
			console.log(`mined a hash cash ticket of 20 puzzles at 14 bits in ${duration}ms`)
		}, 120 * Time.second)
	})
	test.skipIf(!javascript_chosen)(
		'a random tick round-trips through both text forms in javascript alone, in-process',
		() => {
			let budget = (fuzz_seconds * Time.second) / fuzz_centers.length // milliseconds to spend on each center
			let cycles = 0
			for (let [center, radius] of fuzz_centers) {
				let c = textToTick(center)
				let stop = Date.now() + budget
				while (Date.now() < stop) {
					let t = randomTick(c, radius)
					if (textToTick(tickToText(t)) != t || isoToTick(tickToIso(t)) != t) throw new Error(`${t} did not round-trip`) // a plain check rather than expect, which would cost more than the functions under test
					sayTick(t, every_field) // and say it with every field, as the fuzz across the editions does, which is where what it says gets compared
					cycles++
				}
			}
			let rate = Math.round(cycles / fuzz_seconds)
			console.log(
				`javascript alone fuzzed ${cycles} ticks through both text forms and sayTick in ${fuzz_seconds} seconds, ${rate} a second`,
			)
		},
		(fuzz_seconds + 60) * Time.second,
	)

	test.skipIf(!javascript_chosen)(
		'tags come out as fast as the edition can make them, in javascript alone, in-process',
		() => {
			let stop = Date.now() + fuzz_seconds * Time.second
			let count = 0
			while (Date.now() < stop) {
				let t = Tag()
				if (!isTag(t)) throw new Error(`${t} is not a tag`)
				count++
			}
			let rate = Math.round(count / fuzz_seconds)
			console.log(
				`javascript alone made ${count} tags in ${fuzz_seconds} seconds, ${rate} a second, each checked with isTag`,
			)
		},
		(fuzz_seconds + 60) * Time.second,
	)

	test.skipIf(!javascript_chosen)(
		'each hash runs as fast as the edition can, in javascript alone, in-process',
		async () => {
			let data = Data({random: Size.mb}) // one mebibyte of random bytes, hashed again and again
			let share = fuzz_seconds / hash_pairs.length // an even share of the seconds for each hash
			let said = []
			for (let [name, all, Hasher] of hash_pairs) {
				let stop = Date.now() + share * Time.second
				let count = 0
				let last
				do {
					last = await all(data) // web crypto's for sha1 and sha256, noble's for blake3
					count++
				} while (Date.now() < stop) // at least once, however few the seconds
				let h = Hasher()
				h.update(data.clipView(0, 1000)) // and once a piece at a time, at a split that lines up with nothing, which must agree
				h.update(data.clipView(1000, data.size()))
				if (h.digest().base16() != last.base16()) throw new Error(`${name} disagreed with itself a piece at a time`)
				said.push(`${name} ${Math.round(count / share)} MiB a second`)
			}
			console.log(`javascript alone hashed one mebibyte again and again: ${said.join(', ')}`)
		},
		(fuzz_seconds + 60) * Time.second,
	)

	test.skipIf(!javascript_chosen)(
		'visual inspection: 50 random 32-byte values, the size of a sha256 hash, in quoted encoding',
		() => {
			let s = ''
			for (let i = 0; i < 50; i++) s += '\n' + dataToQuoted(Data({random: 32}))
			console.log(s)
		},
	)

	test.skipIf(!javascript_chosen)(
		'length demonstration: quoted encoding on random 32-byte values, the size of a sha256 hash',
		() => {
			let plain = 0
			let shorter = 0
			let same = 0
			let longer = 0
			let total = 0
			let base16Length = 32 * 2
			let stop = Date.now() + fuzz_seconds * Time.second
			while (Date.now() < stop) {
				let d = Data({random: 32})
				let q = dataToQuoted(d)
				let isPlain = q == d.base16()
				if (isPlain) plain++
				else if (q.length < base16Length) shorter++
				else if (q.length > base16Length) longer++
				else same++
				total++
			}
			let quoted = shorter + same + longer
			let percent = n => ((n / total) * 100).toFixed(3)
			let p = { // Each count as a percent of the total, for the report below.
				plain: percent(plain),
				quoted: percent(quoted),
				shorter: percent(shorter),
				same: percent(same),
				longer: percent(longer),
			}
			console.log(
				'\n' + deindent`
					${total} random 32-byte values in ${fuzz_seconds} seconds
					${p.plain}% stayed plain base16
					${p.quoted}% got quoted sections: ${p.shorter}% shorter, ${p.same}% same, ${p.longer}% longer
				`,
			)
		},
		(fuzz_seconds + 60) * Time.second,
	)

	test.skipIf(!javascript_chosen)('quoted encoding round-trips random data, in javascript alone, in-process', () => {
		let stop = Date.now() + fuzz_seconds * Time.second
		let cycles = 0
		while (Date.now() < stop) {
			let d = Data({random: 1 + Math.floor(Math.random() * Size.kb)})
			let q = dataToQuoted(d)
			let u = quotedToData(q)
			if (u.base16() != d.base16()) throw new Error(`${d.base16()} did not round-trip`) // a plain check rather than expect, which would cost more than the functions under test
			cycles++
		}
		console.log(`javascript alone made ${cycles} quoted encoding round trips in ${fuzz_seconds} seconds`)
	}, (fuzz_seconds + 60) * Time.second)

	test.skipIf(!javascript_chosen)(
		'a random outline round-trips through both forms, and writes the same bytes from any order and any hand-written text, in javascript alone, in-process',
		() => {
			let stop = Date.now() + fuzz_seconds * Time.second
			let cycles = 0
			while (Date.now() < stop) {
				let o = randomOutline(5)
				let before = outlineShape(o)
				let d = o.data() // the canonical bytes
				let t = o.text() // and the canonical text
				let fail = what => {
					throw new Error(`${what}: ${t}`) // a plain check rather than expect, which would cost more than the functions under test
				}
				if (outlineShape(o) != before) fail('a writer changed the outline')
				if (dataToOutline(d).data().base16() != d.base16()) fail('the bytes did not round-trip')
				if (dataToOutline(d).text() != t) fail('the bytes read to other text')
				if (textToOutline(t).data().base16() != d.base16()) fail('the text read to other bytes')
				let shuffled = shuffledOutline(o)
				if (shuffled.data().base16() != d.base16()) fail('the same outline in another order wrote other bytes')
				shuffled.sort()
				if (outlineShape(shuffled) != outlineShape(dataToOutline(d))) {
					fail('sort in place disagreed with the sort the writers do')
				}
				let sloppy = sloppyText(o)
				if (textToOutline(sloppy).data().base16() != d.base16()) {
					fail(`hand-written text read to other bytes, from ${JSON.stringify(sloppy)}`)
				}
				cycles++
			}
			let rate = Math.round(cycles / fuzz_seconds)
			console.log(
				`javascript alone fuzzed ${cycles} random outlines through both forms, in any order, and as hand-written text, in ${fuzz_seconds} seconds, ${rate} a second`,
			)
		},
		(fuzz_seconds + 60) * Time.second,
	)

	test.skipIf(!javascript_chosen)(
		'the readers take only what reads back the same: changed bytes, text, and spans refuse, or read to a form that round-trips, in javascript alone, in-process',
		() => {
			let stop = Date.now() + fuzz_seconds * Time.second
			let cycles = 0
			let refused = 0
			while (Date.now() < stop) {
				let o = randomOutline(3)

				// the binary reader is strict: whatever bytes it takes are exactly the bytes its writer writes
				let d = mutatedData(o.data())
				let fromData
				try {
					fromData = dataToOutline(d)
				} catch {
					refused++ // refused, which is fine; the property is about what it takes
				}
				if (fromData && fromData.data().base16() != d.base16()) {
					throw new Error(`the binary reader took ${d.base16()}, and wrote back ${fromData.data().base16()}`)
				}

				// the text reader is lenient, but whatever text it takes, it writes back as text that reads to the same outline
				let s = mutatedText(o.text())
				let fromText
				try {
					fromText = textToOutline(s)
				} catch {
					refused++
				}
				if (fromText) {
					let t = fromText.text()
					if (textToOutline(t).text() != t || textToOutline(t).data().base16() != fromText.data().base16()) {
						throw new Error(`the text reader took ${JSON.stringify(s)}, and its text did not read back the same`)
					}
				}

				// and a span is strict, too: a size writes as one set of bytes, and reads back from them, and no other bytes read to it
				let n = Math.floor(Math.random() * 2 ** Math.floor(Math.random() * 29)) // as often small as large, up to the most four bytes hold
				let e = spanEncode(n)
				let r = spanDecode(e, 0)
				if (r.value != n || r.bytesRead != e.size()) throw new Error(`the span of ${n} did not round-trip`)
				let x = Data({random: 1 + Math.floor(Math.random() * 5)})
				let fromSpan
				try {
					fromSpan = spanDecode(x, 0)
				} catch {
					refused++
				}
				if (fromSpan && spanEncode(fromSpan.value).base16() != x.clipView(0, fromSpan.bytesRead).base16()) {
					throw new Error(`the span reader took ${x.base16()} as ${fromSpan.value}, which writes as other bytes`)
				}
				cycles++
			}
			let rate = Math.round(cycles / fuzz_seconds)
			let reads = cycles * 3 // Each cycle reads changed bytes, changed text, and a random span.
			console.log(
				`javascript alone changed ${cycles} random outlines' bytes and text, and read random spans, in ${fuzz_seconds} seconds, ${rate} a second, and the readers refused ${refused} of the ${reads}`,
			)
		},
		(fuzz_seconds + 60) * Time.second,
	)

	describe('every edition', () => {
		let editions
		beforeAll(async () => {
			editions = await startEditions()
		}, 180_000)
		afterAll(() => stopEditions(editions))

		test('a random tick round-trips through both text forms in every edition, and every edition agrees', async () => {
			let budget = (fuzz_seconds * Time.second) / fuzz_centers.length
			let cycles = 0
			for (let [center, radius] of fuzz_centers) {
				let c = textToTick(center)
				let stop = Date.now() + budget
				while (Date.now() < stop) {
					let t = randomTick(c, radius)
					let text = tickToText(t)
					let iso = tickToIso(t)
					let said = sayTick(t, every_field)
					await Promise.all(
						Object.entries(editions).map(async ([name, e]) => {
							expect(await e.tickToText(t), name).toBe(text) // every edition writes the same text, which pins rust's hand-rolled calendar against three platforms
							expect(await e.tickToIso(t), name).toBe(iso)
							expect(await e.sayTick(t, every_field), name).toBe(said) // and says it the same way, which pins rust's weekday arithmetic too
							expect(await e.textToTick(text), name).toBe(t) // and reads it back exactly
							expect(await e.isoToTick(iso), name).toBe(t)
						}),
					)
					cycles++
				}
			}
			let rate = Math.round(cycles / fuzz_seconds)
			console.log(
				`every edition fuzzed ${cycles} ticks through both text forms and sayTick in ${fuzz_seconds} seconds, ${rate} a second, each a round trip over the pipes to three drivers`,
			)
		}, (fuzz_seconds + 60) * Time.second)

		test(
			"a random template and span say the same in every edition, which pins rust's two scanners against three platforms' regular expressions",
			async () => {
				let stop = Date.now() + fuzz_seconds * Time.second
				let cycles = 0
				while (Date.now() < stop) {
					let span = randomSpan()
					let duration = randomTemplate(duration_pieces)
					let t = Math.floor(Math.random() * (tick_max + 1)) // any tick in the range, since what's random here is the template
					let tick = randomTemplate(tick_pieces)
					let said = [
						sayDuration(span, duration),
						sayTick(t, tick),
						sayTimeRemaining(span), // and the shortcuts on the same span
						sayTimeRemainingCoarse(span),
						sayTimeRace(span),
					]
					await Promise.all(
						Object.entries(editions).map(async ([name, e]) => {
							expect(
								[
									await e.sayDuration(span, duration),
									await e.sayTick(t, tick),
									await e.sayTimeRemaining(span),
									await e.sayTimeRemainingCoarse(span),
									await e.sayTimeRace(span),
								],
								`${name}: ${JSON.stringify([span, duration, t, tick])}`, // the inputs, so a mismatch can be pinned as a vector
							).toEqual(said)
						}),
					)
					cycles++
				}
				let rate = Math.round(cycles / fuzz_seconds)
				console.log(
					`every edition fuzzed ${cycles} random templates through sayDuration and sayTick, and spans through the shortcuts, in ${fuzz_seconds} seconds, ${rate} a second`,
				)
			},
			(fuzz_seconds + 60) * Time.second,
		)

		test('random bytes hash the same in every edition, all at once and a piece at a time', async () => {
			let stop = Date.now() + fuzz_seconds * Time.second
			let cycles = 0
			while (Date.now() < stop) {
				let data = Data({random: randomLength()})
				let whole = {base16: data.base16()} // bytes cross to the drivers tagged, as the vectors carry them
				let pieces = randomPieces(data).map(p => ({base16: p.base16()}))
				await Promise.all(
					Object.entries(editions).map(async ([name, e]) => {
						for (let [hash, all, Hasher] of hash_pairs) {
							let expected = {base16: (await all(data)).base16()} // javascript's answer in-process, which every edition's must match
							expect(await e[hash](whole), name).toEqual(expected)
							expect(await e[Hasher.name](pieces), name).toEqual(expected) // and the same a piece at a time, from the hasher by its protocol name, like Sha1; this is what pins noble's blake3 against the official implementation in rust and python
						}
					}),
				)
				cycles++
			}
			let rate = Math.round(cycles / fuzz_seconds)
			console.log(
				`every edition fuzzed ${cycles} random inputs through all three hashes, both forms, in ${fuzz_seconds} seconds, ${rate} a second`,
			)
		}, (fuzz_seconds + 60) * Time.second)

		test(
			'random text with every kind of whitespace trims, asks, cuts, and deindents the same in every edition',
			async () => {
				let stop = Date.now() + fuzz_seconds * Time.second
				let cycles = 0
				while (Date.now() < stop) {
					let s = randomText(12)
					let tag = randomText(2) || 'a' // a tag of at least one character, which may or may not be in the text
					let expected = {
						trim: trim(s),
						isText: isText(s),
						cut: cut(s, tag),
						cutLast: cutLast(s, tag),
						deindent: deindent([s]),
					} // javascript's answers in-process, which every edition's must match; deindent takes the text as a template's one piece
					for (let [name, e] of Object.entries(editions)) {
						let answer = {
							trim: await e.trim(s),
							isText: await e.isText(s),
							cut: await e.cut(s, tag),
							cutLast: await e.cutLast(s, tag),
							deindent: await e.deindent(s),
						}
						expect(answer, `${name} given ${JSON.stringify(s)} and the tag ${JSON.stringify(tag)}`).toEqual(expected) // compared as values, since an edition's json can write an object's keys in another order
					}
					cycles++
				}
				let rate = Math.round(cycles / fuzz_seconds)
				console.log(
					`every edition fuzzed ${cycles} random texts through trim, isText, cut, cutLast, and deindent in ${fuzz_seconds} seconds, ${rate} a second`,
				)
			},
			(fuzz_seconds + 60) * Time.second,
		)

		test(
			'random outlines write the same text and bytes in every edition, and read the same outline, or refuse, from changed bytes, changed text, and sloppy hand-written text',
			async () => {
				let stop = Date.now() + fuzz_seconds * Time.second
				let cycles = 0
				while (Date.now() < stop) {
					let o = randomOutline(4)
					let tree = outlineTree(o)
					let bytes = {base16: mutatedData(o.data()).base16()}
					let changed = mutatedText(o.text())
					let sloppy = sloppyText(o)
					let expected = {
						text: o.text(),
						data: {base16: o.data().base16()},
						fromBytes: await answerOrRefusal(() => outlineTree(dataToOutline(Data(bytes)))),
						fromChanged: await answerOrRefusal(() => outlineTree(textToOutline(changed))),
						fromSloppy: await answerOrRefusal(() => outlineTree(textToOutline(sloppy))),
					} // javascript's answers in-process, which every edition's must match
					for (let [name, e] of Object.entries(editions)) {
						let answer = {
							text: await e.Outline(tree, 'text'),
							data: await e.Outline(tree, 'data'),
							fromBytes: await answerOrRefusal(() => e.dataToOutline(bytes)),
							fromChanged: await answerOrRefusal(() => e.textToOutline(changed)),
							fromSloppy: await answerOrRefusal(() => e.textToOutline(sloppy)),
						}
						expect(
							answer,
							`${name} given ${JSON.stringify(tree)}, the bytes ${bytes.base16}, ` +
								`and the texts ${JSON.stringify(changed)} and ${JSON.stringify(sloppy)}`,
						).toEqual(expected)
					}
					cycles++
				}
				let rate = Math.round(cycles / fuzz_seconds)
				console.log(
					`every edition fuzzed ${cycles} random outlines through both writers, and changed bytes, changed text, and sloppy text through both readers, in ${fuzz_seconds} seconds, ${rate} a second`,
				)
			},
			(fuzz_seconds + 60) * Time.second,
		)

		test(
			'random tiny files with random tiny protocols get the same fuji hashes in every edition, from a file, from a stream, and fed to a hasher',
			async () => {
				let stop = Date.now() + fuzz_seconds * Time.second
				let cycles = 0
				while (Date.now() < stop) {
					let between = (low, high) => low + Math.floor(Math.random() * (high - low + 1))
					let protocol = {
						pieces: {title: 'Test.Pieces.SHA256.10-20B.', size: between(10, 20)},
						tips: {title: 'Test.Tips.SHA256.5-15B.', size: between(5, 15)},
					} // small files and tiny block sizes, the way the original, the JavaScript ergo grew from, fuzzes them, so every case crosses many pieces and stripes
					let data = Data({random: between(1, 500)})
					let file = {base16: data.base16()}
					let pieces = randomPieces(data).map(p => ({base16: p.base16()}))
					let fed = randomPieces(data).map(p => ({base16: p.base16()})) // cut another way, for the hasher
					let expected = await call('hashStream', [pieces, protocol])
					let tip = await call('hashFile', [file, protocol])
					expect(tip.tipHash).toEqual(expected.tipHash) // importantly, make sure we get the same tip hash from slicing the file and peeking at the stream!
					await Promise.all(
						Object.entries(editions).map(async ([name, e]) => {
							expect(await e.hashStream(pieces, protocol), name).toEqual(expected)
							expect(await e.hashFile(file, protocol), name).toEqual(tip)
							expect(await e.FujiHasher(data.size(), fed, protocol), name).toEqual(expected)
						}),
					)
					cycles++
				}
				let rate = Math.round(cycles / fuzz_seconds)
				console.log(
					`every edition fuzzed ${cycles} tiny files through both fuji hashes, from a file, a stream, and a hasher, in ${fuzz_seconds} seconds, ${rate} a second`,
				)
			},
			(fuzz_seconds + 60) * Time.second,
		)

		test(
			'random realistic files, with the real protocol, get the same fuji hashes in every edition, from a file, from a stream, and fed to a hasher',
			async () => {
				let stop = Date.now() + fuzz_seconds * Time.second
				let cycles = 0
				while (Date.now() < stop) {
					let size = 1 + Math.floor(Math.random() * 20 * Size.mb) // realistic files, as the original tests them, up to 20 MiB, across several 4 MiB pieces
					let unit = Data({random: 1 + Math.floor(Math.random() * 5000)})
					let file = {repeat: unit.base16(), length: size} // random bytes repeated to the size, so each edition makes the file from a line of json rather than 40 MB of base16
					let a = new Uint8Array(size)
					for (let i = 0; i < size; i += unit.size()) a.set(unit.array().subarray(0, size - i), i) // the same bytes here, in-process
					let expected = await call('hashStream', [[file]])
					let tip = await call('hashFile', [file])
					expect(tip.tipHash).toEqual(expected.tipHash) // importantly, make sure we get the same tip hash from slicing the file and peeking at the stream!
					let hasher = FujiHasher({size})
					for (let piece of randomPieces(Data({array: a}))) await hasher.update(piece) // pieces of any size, some larger than the conveyor belt
					let both = await hasher.digest()
					expect(both.tipHash.base16()).toBe(expected.tipHash.base16)
					expect(both.pieceHash.base16()).toBe(expected.pieceHash.base16)
					await Promise.all(
						Object.entries(editions).map(async ([name, e]) => {
							expect(await e.hashStream([file]), name).toEqual(expected)
							expect(await e.hashFile(file), name).toEqual(tip)
							expect(await e.FujiHasher(size, [file]), name).toEqual(expected)
						}),
					)
					cycles++
				}
				console.log(
					`every edition fuzzed ${cycles} realistic files through both fuji hashes, from a file, a stream, and a hasher, in ${fuzz_seconds} seconds`,
				)
			},
			(fuzz_seconds + 120) * Time.second,
		)

		test(
			'the original realistic files, with the real protocol, hash to the original answers in every edition',
			async () => {
				let b16 = s => ({base16: Data({base32: s}).base16()})
				for (let [tip, piece, seed, size] of [
					[
						'3UHG26C6MLS3DDNBQIEPWKI23P7TBXTLW36ENWYOFTDSLMOS2MRA',
						'I464HASPP45J62P4IC3ANMDWMJKWGLSKBTJQGYLD4PQ5KQIPFEJQ',
						6317,
						5911493,
					],
					[
						'FI5OSG7AGTDWIC7EGIOCT4RHUZ3ML2K4JALXH4F2SNMHSQKA666Q',
						'63TIRHGUKSBOI54P6BPFW56GVCOIKXGWVQEDY353P6S4MX7YZIMA',
						927,
						6427647,
					],
				]) {
					let file = {mulberry: seed, length: size} // medium files 🖼️, more than one 4 MiB piece each
					for (let [name, e] of Object.entries(editions)) {
						expect(await e.hashFile(file), name).toEqual({tipHash: b16(tip)})
						expect(await e.hashStream([file]), name).toEqual({tipHash: b16(tip), pieceHash: b16(piece)})
						expect(await e.FujiHasher(size, [file]), name).toEqual({tipHash: b16(tip), pieceHash: b16(piece)}) // and all of it in one update, more than a piece at once
					}
				}
				// the original 19.7 MB and 28 MB files can't be pinned this way: their mulberry seed grows past the integers a double holds exactly at about 19.7 MB, so no generator that wraps at 32 bits can make their last bytes
			},
			(fuzz_seconds + 120) * Time.second,
		)
	})
})
