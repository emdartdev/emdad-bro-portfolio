import re, unicodedata
def bare(s): return re.sub(r'\s+', ' ', ''.join(c if unicodedata.category(c)[0] in 'LMN' or c == ' ' else ' ' if c in '-—' else '' for c in unicodedata.normalize('NFC', s.lower()))).strip()
# Whisper often writes Bangla speech in Hindi letters. The two alphabets lie 128 places apart, so both are turned into the same bare consonants before they are compared.
SAME = {ord(a): ord(b) for a, b in ['খক', 'ঘগ', 'ছচ', 'ঝজ', 'যজ', 'ঠট', 'ঢট', 'ডট', 'থত', 'দত', 'ধত', 'ৎত', 'ফপ', 'ভব', 'ণন', 'ঞন', 'ঙন', 'ংন', 'শস', 'ষস', 'লল']}
def bones(s):
    s = unicodedata.normalize('NFD', s).replace('\u092f', ''); s = ''.join(chr(ord(c) + 0x80) if 0x900 <= ord(c) <= 0x97F else c for c in s).replace('\u09b5', '\u09ac').replace('\u09af\u09bc', '').replace('\u09df', '').replace('\u09dc', 'র').replace('\u09dd', 'র').replace('\u09a1\u09bc', 'র').replace('\u09a2\u09bc', 'র')
    return ''.join(c for c in s.translate(SAME) if 'ক' <= c <= 'হ')
if __name__ == '__main__': assert bones('আমার একটা সিন্দুকে নয় কোটি টাকা আছে') == bones('आमार अक टा शिन्दूके नोय कोटी टाका आछे'), (bones('আমার একটা সিন্দুকে নয় কোটি টাকা আছে'), bones('आमार अक टा शिन्दूके नोय कोटी टाका आछे'))
