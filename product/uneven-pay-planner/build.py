"""Builds the Uneven Pay Planner. Usage: build.py OUT.xlsx [--example]"""
import sys, datetime as dt, random
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import FormulaRule
from openpyxl.chart import BarChart, LineChart, Reference
from openpyxl.utils import get_column_letter as L

OUT, EX = sys.argv[1], '--example' in sys.argv
GREEN, TOM, MINT, INPUT, LINE = '123C2F', 'D9401C', 'E9F3EC', 'FFF6C7', 'C9D8CF'
MONEY = '$#,##0.00;-$#,##0.00;"-"'; WHOLE = '$#,##0;-$#,##0;"-"'
N = 1500                      # log rows
F, T = 7, 6 + N               # first / last log row
fill = lambda c: PatternFill('solid', start_color=c)
thin = Side(style='thin', color=LINE)
wb = Workbook(); wb.remove(wb.active)

def sheet(name, title, sub, widths, tab=GREEN):
    ws = wb.create_sheet(name); ws.sheet_view.showGridLines = False
    ws.sheet_properties.tabColor = tab
    for i, w in enumerate(widths, 1): ws.column_dimensions[L(i)].width = w
    for r in (1, 2):
        for c in range(1, len(widths) + 1): ws.cell(r, c).fill = fill(GREEN)
    ws['B1'] = title; ws['B1'].font = Font(name='Arial', size=18, bold=True, color='FFFFFF')
    ws['B2'] = sub; ws['B2'].font = Font(name='Arial', size=10, color='D5E8DC')
    ws.row_dimensions[1].height = 34; ws.row_dimensions[2].height = 22
    ws['B1'].alignment = ws['B2'].alignment = Alignment(vertical='center')
    ws.page_setup.orientation = 'landscape'; ws.page_setup.fitToWidth = 1; ws.page_setup.fitToHeight = 0
    ws.sheet_properties.pageSetUpPr.fitToPage = True
    return ws
def put(ws, ref, v, bold=False, size=10, color='1B2A23', fmt=None, inp=False, bg=None, wrap=False, h=None):
    c = ws[ref]; c.value = v
    c.font = Font(name='Arial', size=size, bold=bold, color='0000FF' if inp else color)
    if fmt: c.number_format = fmt
    if inp: c.fill = fill(INPUT); c.border = Border(thin, thin, thin, thin)
    if bg: c.fill = fill(bg)
    c.alignment = Alignment(wrap_text=wrap, vertical='top' if wrap else 'center', horizontal=h)
    return c
LEFT = {'Job','Your jobs','Month','Bill','Notes','Date','What','Category','Pay received in','Federal due date'}
def head(ws, row, labels, col=2):
    for i, t in enumerate(labels):
        c = put(ws, f'{L(col+i)}{row}', t, True, 10, 'FFFFFF', bg=GREEN)
        c.alignment = Alignment(wrap_text=True, vertical='center', horizontal='left' if t in LEFT else 'right')
    ws.row_dimensions[row].height = 32

MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December']

# ---------- Start here
s = sheet('Start here', 'Uneven Pay Planner 2027', 'For people paid in tips, shifts and gigs', [3, 6, 100])
steps = ['Open Setup. Type your jobs, the pay you kept in recent months, and your steady paycheck.',
 'Open Bills. List what goes out every month.',
 'After each shift or payout, add one row to Pay log.',
 'When you buy something that is not a listed bill, add one row to Spending.',
 'Check Today. It shows what you can safely spend per day for the rest of the month.']
put(s, 'B4', 'Set up in about 10 minutes', True, 13)
for i, t in enumerate(steps):
    put(s, f'B{5+i}', i + 1, True, 12, TOM, h='center'); put(s, f'C{5+i}', t, size=11); s.row_dimensions[5+i].height = 22
put(s, 'B11', 'How it works', True, 13)
notes = ['Every payment lands in one pot, after a share is set aside for tax.',
 'You pay yourself the same amount from the pot each month: your steady paycheck.',
 'Good months fill the pot. Slow months draw it down.']
for i, t in enumerate(notes): put(s, f'C{12+i}', t, size=11)
put(s, 'B16', 'Which cells to edit', True, 13)
put(s, 'B17', None, inp=True); put(s, 'C17', 'Yellow cells are yours to fill in. Everything else calculates by itself.', size=11)
put(s, 'C18', 'In Google Sheets: upload the file to Google Drive, open it, then choose File > Save as Google Sheets.', size=11)
put(s, 'B20', 'Please note', True, 13)
put(s, 'C21', 'This planner helps you organize money. It is not tax or financial advice. The tax percentages are ones you choose; ask a tax professional what fits you.', size=11, wrap=True)
s.row_dimensions[21].height = 32

# ---------- Today
d = sheet('Today', 'Today', 'Pick a month in the yellow cell', [3, 34, 18, 4, 34, 18, 16, 16], TOM)
put(d, 'B4', 'Month', True, 11)
put(d, 'C4', '=INDEX($H$41:$H$52,IF(YEAR(TODAY())=2027,MONTH(TODAY()),1))' if not EX else 'March', inp=True, bold=True, size=11)
put(d, 'E4', 'The month follows the calendar. To look at another one, pick it from the list.', size=9, color='5B6B62')
for i, m in enumerate(MONTHS): put(d, f'H{41+i}', m, size=8, color='FFFFFF')
dv = DataValidation(type='list', formula1='$H$41:$H$52', allow_blank=False); d.add_data_validation(dv); dv.add('C4')
put(d, 'B5', 'Days left, counting today', size=10)
mi = 'MATCH($C$4,$H$41:$H$52,0)'
# past month: 0 days, current: remaining, future: whole month
today = 'TODAY()' if not EX else 'DATE(2027,3,18)'
put(d, 'C5', f'=MAX(0,DAY(DATE(2027,{mi}+1,0))-MAX(0,{today}-DATE(2027,{mi},1)))', fmt='0')
for c in 'BC': 
    for r in (7, 8): d[f'{c}{r}'].fill = fill(MINT)
put(d, 'B7', 'Safe to spend per day', True, 13, bg=MINT)
put(d, 'C7', '=IF(C5=0,0,MAX(0,C13)/C5)', True, 22, TOM, MONEY, bg=MINT); d.row_dimensions[7].height = 40
put(d, 'B8', '=IF(C13<0,"Over this month\'s paycheck. Pause extra spending.",IF(C5=0,"This month is finished.","Bills are already taken out."))', size=9, bg=MINT)
put(d, 'B10', 'Your steady paycheck', size=11); put(d, 'C10', '=Setup!C15', fmt=MONEY, size=11)
put(d, 'B11', 'Minus monthly bills', size=11); put(d, 'C11', '=Bills!C4', fmt=MONEY, size=11)
put(d, 'B12', 'Minus spending so far', size=11); put(d, 'C12', f'=INDEX(Year!G6:G17,{mi})', fmt=MONEY, size=11)
put(d, 'B13', 'Left to spend this month', True, 11); put(d, 'C13', '=C10-C11-C12', True, fmt=MONEY, size=11)
d['B13'].border = d['C13'].border = Border(top=Side(style='medium', color=GREEN))
put(d, 'E7', 'In the pot after this paycheck', True, 13)
put(d, 'F7', f'=INDEX(Year!I6:I17,{mi})', True, 16, GREEN, MONEY)
put(d, 'E8', '=IF(F7<0,"The pot is short. Earn more or lower your steady paycheck.",IF(Setup!C15=0,"Add your steady paycheck in Setup.","Covers "&TEXT(F7/Setup!C15,"0.0")&" more months of paychecks"))', size=9)
put(d, 'E10', 'Pay received this month', size=11); put(d, 'F10', f'=INDEX(Year!C6:C17,{mi})', fmt=MONEY, size=11)
put(d, 'E11', 'Set aside for tax', size=11); put(d, 'F11', f'=INDEX(Year!D6:D17,{mi})', fmt=MONEY, size=11)
put(d, 'E12', 'Went into the pot', size=11); put(d, 'F12', f'=INDEX(Year!E6:E17,{mi})', fmt=MONEY, size=11)
put(d, 'E13', 'Next tax date', True, 11)
put(d, 'F13', f'=IF({today}<=DATE(2027,4,15),DATE(2027,4,15),IF({today}<=DATE(2027,6,15),DATE(2027,6,15),IF({today}<=DATE(2027,9,15),DATE(2027,9,15),DATE(2028,1,18))))', True, 11, fmt='mmm d, yyyy', h='right')
put(d, 'B16', 'Which job really pays best?', True, 13); put(d, 'C16', 'All year, before tax', size=9, color='5B6B62')
head(d, 17, ['Job', 'Pay', '', 'Hours', 'Pay per hour', 'Miles', 'Pay per mile'])
for i in range(6):
    r, q = 18 + i, 6 + i
    put(d, f'B{r}', f'=IF(Setup!B{q}="","",Setup!B{q})', size=11)
    for col, src in (('C','D'),('E','E'),('G','F')):
        put(d, f'{col}{r}', f'=IF(Setup!B{q}="","",SUMIFS(\'Pay log\'!{src}${F}:{src}${T},\'Pay log\'!C${F}:C${T},Setup!B{q}))', size=11, fmt=MONEY if src=='D' else '#,##0.0;-#,##0.0;"-"', h='right')
    put(d, f'F{r}', f'=IF(N(E{r})=0,"",C{r}/E{r})', True, 11, TOM, MONEY, h='right')
    put(d, f'H{r}', f'=IF(N(G{r})=0,"",C{r}/G{r})', size=11, fmt=MONEY, h='right')
    for c in 'BCDEFGH': d[f'{c}{r}'].border = Border(bottom=thin)
d.conditional_formatting.add('F18:F23', FormulaRule(formula=['AND(ISNUMBER($F18),$F18=MAX($F$18:$F$23))'], fill=fill(MINT)))
d.conditional_formatting.add('C13', FormulaRule(formula=['$C$13<0'], font=Font(color='C00000', bold=True)))
d.conditional_formatting.add('F7', FormulaRule(formula=['$F$7<0'], font=Font(color='C00000', bold=True)))
d.print_area = 'A1:H24'

# ---------- Setup
s = sheet('Setup', 'Setup', 'Fill in the yellow cells once, then change them whenever you like', [3, 38, 20, 4, 30, 20])
head(s, 5, ['Your jobs', 'Set aside for tax'])
put(s, 'B4', '1. Jobs and tax share', True, 13); put(s, 'E4', '2. Recent months', True, 13)
jobs = [('Restaurant', .05), ('Rideshare', .25), ('Weekend gigs', .25)] if EX else [('Job 1', .20)]
for i in range(6):
    j = jobs[i] if i < len(jobs) else (None, None)
    put(s, f'B{6+i}', j[0], inp=True, size=11); put(s, f'C{6+i}', j[1], inp=True, fmt='0%', size=11)
head(s, 5, ['Month', 'Pay you kept'], 5)
past = [3120, 2480, 3650, 2390, 2710, 3340]
for i in range(6):
    put(s, f'E{6+i}', f'{i+1} month{"s" if i else ""} ago', size=11)
    put(s, f'F{6+i}', past[i] if EX else None, inp=True, fmt=WHOLE, size=11)
put(s, 'E12', 'Suggested steady paycheck', True, 11)
put(s, 'F12', '=IF(COUNT(F6:F11)=0,0,IF(COUNT(F6:F11)<3,MIN(F6:F11),(SMALL(F6:F11,1)+SMALL(F6:F11,2)+SMALL(F6:F11,3))/3))', True, 11, TOM, WHOLE)
put(s, 'E13', 'The average of your three slowest months.', size=9, color='5B6B62')
put(s, 'B14', '3. Your plan', True, 13)
put(s, 'B15', 'Steady paycheck per month', size=11); put(s, 'C15', 2300 if EX else None, inp=True, fmt=WHOLE, size=11)
put(s, 'B16', 'Money in the pot at the start', size=11); put(s, 'C16', 900 if EX else None, inp=True, fmt=WHOLE, size=11)
put(s, 'B17', 'First month you use this planner', size=11); put(s, 'C17', 'January', inp=True, size=11)
dv = DataValidation(type='list', formula1='Today!$H$41:$H$52'); s.add_data_validation(dv); dv.add('C17')
put(s, 'B19', 'About the tax share', True, 11)
put(s, 'B20', 'The 20% is only a starting point. If your employer already takes tax from your pay, you may need less for that job. With gig work, usually nothing is taken out for you. Ask a tax professional for your number.', size=10, wrap=True)
s.merge_cells('B20:F20'); s.row_dimensions[20].height = 44
put(s, 'B22', 'Spending categories', True, 13)
cats = ['Groceries','Eating out','Gas and transport','Car repairs','Health','Clothes','Fun','Kids and pets','Gifts','Other']
for i, c in enumerate(cats): put(s, f'B{23+i}', c, inp=True, size=11)

# ---------- Bills
b = sheet('Bills', 'Bills', 'What goes out every month, no matter what you earned', [3, 38, 18, 14, 34])
put(b, 'B4', 'Total per month', True, 13); put(b, 'C4', '=SUM(C7:C36)', True, 13, TOM, MONEY)
head(b, 6, ['Bill', 'Amount', 'Due day', 'Notes'])
put(b, 'B5', 'Example (not counted): Phone, 45, due day 12', size=9, color='5B6B62')
bills = [('Rent', 1050, 1, 'Half, shared with roommate'), ('Phone', 45, 12, ''), ('Car insurance', 128, 5, ''), ('Electric', 70, 20, 'Average'), ('Internet', 40, 18, ''), ('Card minimum', 60, 25, '')] if EX else []
for i in range(30):
    x = bills[i] if i < len(bills) else (None,)*4
    for c, v, f in zip('BCDE', x, (None, MONEY, '0', None)): put(b, f'{c}{7+i}', v or None, inp=True, fmt=f, size=11)

# ---------- Pay log
p = sheet('Pay log', 'Pay log', 'One row per shift or payout. Fill in the yellow cells; the rest is automatic', [3, 14, 24, 14, 10, 10, 16, 16, 16])
put(p, 'B4', 'Pay is everything you received: cash tips, card tips, wages and app payouts.', size=10)
put(p, 'B5', 'Example (not counted): 1/8/2027, Restaurant, 142.50, 6 hours, 0 miles', size=9, color='5B6B62')
head(p, 6, ['Date', 'Job', 'Pay', 'Hours', 'Miles', 'Set aside for tax', 'Goes in the pot', 'Pay per hour'])
w = sheet('Spending', 'Spending', 'Only things that are not on your Bills tab', [3, 14, 36, 24, 14])
put(w, 'B5', 'Example (not counted): 1/9/2027, Weekly shop, Groceries, 58.20', size=9, color='5B6B62')
head(w, 6, ['Date', 'What', 'Category', 'Amount'])
rows, sp = [], []
if EX:
    random.seed(7); day = dt.date(2027, 1, 2)
    while day <= dt.date(2027, 3, 18):
        wd = day.weekday(); slow = {1: .86, 2: .97, 3: 1.2}[day.month]
        if wd in (1, 2, 3, 4): h = random.choice([5.5, 6, 7]); rows.append((day, 'Restaurant', round(h*random.uniform(19, 28)*slow, 2), h, None))
        if wd == 5: h = random.choice([4, 5]); rows.append((day, 'Rideshare', round(h*random.uniform(17, 23)*slow, 2), h, round(h*random.uniform(14, 19))))
        if wd == 6 and day.day % 2: rows.append((day, 'Weekend gigs', random.choice([160, 180, 220]), 5, 12))
        if wd == 0: sp.append((day, 'Weekly shop', 'Groceries', round(random.uniform(48, 74), 2)))
        if wd == 3: sp.append((day, 'Gas', 'Gas and transport', round(random.uniform(24, 38), 2)))
        if wd == 5: sp.append((day, random.choice(['Tacos', 'Movie', 'Coffee with Sam']), random.choice(['Eating out', 'Fun']), round(random.uniform(9, 34), 2)))
        day += dt.timedelta(1)
def cellf(ws, r, c, v, fmt, inp):
    x = ws.cell(r, c, v); x.font = INF if inp else CAL; x.border = BOX
    if inp: x.fill = YEL
    if fmt: x.number_format = fmt
    if fmt == 'mmm d': x.alignment = Alignment(horizontal='left')
INF, CAL = Font(name='Arial', size=10, color='0000FF'), Font(name='Arial', size=10, color='1B2A23')
YEL, BOX = fill(INPUT), Border(bottom=thin)
for i in range(N):
    r = F + i; x = rows[i] if i < len(rows) else (None,)*5
    for c, (v, f) in enumerate(zip(x, ('mmm d', None, MONEY, '0.0', '0')), 2): cellf(p, r, c, v, f, True)
    cellf(p, r, 7, f'=IF(D{r}="","",ROUND(D{r}*IFERROR(INDEX(Setup!$C$6:$C$11,MATCH(C{r},Setup!$B$6:$B$11,0)),0),2))', MONEY, False)
    cellf(p, r, 8, f'=IF(D{r}="","",D{r}-G{r})', MONEY, False)
    cellf(p, r, 9, f'=IF(OR(D{r}="",N(E{r})=0),"",D{r}/E{r})', MONEY, False)
    x = sp[i] if i < len(sp) else (None,)*4
    for c, (v, f) in enumerate(zip(x, ('mmm d', None, None, MONEY)), 2): cellf(w, r, c, v, f, True)
for ws, ref in ((p, 'A7'), (w, 'A7')): ws.freeze_panes = ref; ws.print_title_rows = '6:6'
date_dv = lambda: DataValidation(type='date', operator='between', formula1='DATE(2027,1,1)', formula2='DATE(2027,12,31)', allow_blank=True, showErrorMessage=True, errorTitle='Check the date', error='Use a date in 2027, such as 1/8/2027.')
num_dv = lambda: DataValidation(type='decimal', operator='greaterThanOrEqual', formula1='0', allow_blank=True, showErrorMessage=True, errorTitle='Numbers only', error='Type a number, such as 142.50.')
for ws, col, dv in ((p,'B',date_dv()), (w,'B',date_dv()), (p,'D',num_dv()), (p,'E',num_dv()), (p,'F',num_dv()),
    (p,'C',DataValidation(type='list', formula1='Setup!$B$6:$B$11', showErrorMessage=True, errorTitle='Pick a job', error='Add the job in Setup first, then pick it here.')),
    (w,'D',DataValidation(type='list', formula1='Setup!$B$23:$B$32', showErrorMessage=True, error='Pick a category from the list. You can edit the list in Setup.'))):
    ws.add_data_validation(dv); dv.add(f'{col}{F}:{col}{T}')

# ---------- Year
y = sheet('Year', 'Year', 'Your 2027, month by month. Nothing to fill in here', [3, 14, 14, 14, 14, 16, 14, 14, 16])
head(y, 5, ['Month', 'Pay received', 'Set aside for tax', 'Into the pot', 'Steady paycheck', 'Spending', 'Bills', 'Pot at month end'])
rng = lambda sh, c: f"'{sh}'!${c}${F}:${c}${T}"
for i, m in enumerate(MONTHS):
    r = 6 + i
    put(y, f'B{r}', m, size=11)
    crit = lambda sh: f"{rng(sh,'B')},\">=\"&DATE(2027,{i+1},1),{rng(sh,'B')},\"<\"&DATE(2027,{i+2},1)"
    for c, src in zip('CDE', 'DGH'): put(y, f'{c}{r}', f"=SUMIFS({rng('Pay log',src)},{crit('Pay log')})", size=11, fmt=WHOLE)
    # A paycheck is drawn from the first month in use
    put(y, f'F{r}', f'=IF({i+1}>=MATCH(Setup!$C$17,Today!$H$41:$H$52,0),Setup!$C$15,0)', size=11, fmt=WHOLE)
    put(y, f'G{r}', f"=SUMIFS({rng('Spending','E')},{crit('Spending')})", size=11, fmt=WHOLE)
    put(y, f'H{r}', f'=IF(F{r}=0,0,Bills!$C$4)', size=11, fmt=WHOLE)
    prev = 'Setup!$C$16' if i == 0 else f'I{r-1}'
    put(y, f'I{r}', f'={prev}+E{r}-F{r}', True, 11, fmt=WHOLE)
    for c in 'BCDEFGHI': y[f'{c}{r}'].border = Border(bottom=thin)
put(y, 'B18', 'Total', True, 11)
for c in 'CDEFGH': put(y, f'{c}18', f'=SUM({c}6:{c}17)', True, 11, fmt=WHOLE)
y.conditional_formatting.add('I6:I17', FormulaRule(formula=['$I6<0'], font=Font(color='C00000', bold=True)))
put(y, 'B19', 'Future months look low until you log their pay.', size=9, color='5B6B62')
ch = BarChart(); ch.type = 'col'; ch.height, ch.width = 8.5, 24; ch.title = 'Uneven pay, steady paycheck'
ch.add_data(Reference(y, min_col=5, min_row=5, max_row=17), titles_from_data=True); ch.set_categories(Reference(y, min_col=2, min_row=6, max_row=17))
ch.series[0].graphicalProperties.solidFill = '2F7D5B'; ch.gapWidth = 60
ln = LineChart(); ln.add_data(Reference(y, min_col=6, min_row=5, max_row=17), titles_from_data=True)
ln.series[0].graphicalProperties.line.solidFill = TOM; ln.series[0].graphicalProperties.line.width = 28000; ln.series[0].smooth = False
ch += ln; ch.roundedCorners = False; ch.legend.position = 'b'; ch.legend.overlay = False; ch.title.overlay = False
ch.x_axis.delete = ch.y_axis.delete = False; ch.y_axis.numFmt = '$#,##0'; y.add_chart(ch, 'B21')

# ---------- Tax
t = sheet('Tax dates', 'Tax dates', 'What you set aside, and when quarterly estimated payments are due', [3, 26, 20, 18, 18, 18])
head(t, 5, ['Pay received in', 'Federal due date', 'Set aside', 'You paid', 'Still set aside'])
put(t, 'B6', 'Sep to Dec 2026', size=11); put(t, 'C6', dt.date(2027,1,15), size=11, fmt='mmm d, yyyy', h='left')
put(t, 'D6', 280 if EX else None, inp=True, fmt=MONEY, size=11); put(t, 'E6', 280 if EX else None, inp=True, fmt=MONEY, size=11); put(t, 'F6', '=D6-E6', fmt=MONEY, size=11)
for i, (n, a, z, due) in enumerate([('Jan to Mar 2027',6,8,dt.date(2027,4,15)),('Apr to May 2027',9,10,dt.date(2027,6,15)),('Jun to Aug 2027',11,13,dt.date(2027,9,15)),('Sep to Dec 2027',14,17,dt.date(2028,1,18))]):
    r = 7 + i
    put(t, f'B{r}', n, size=11); put(t, f'C{r}', due, size=11, fmt='mmm d, yyyy', h='left')
    put(t, f'D{r}', f'=SUM(Year!D{a}:D{z})', size=11, fmt=MONEY); put(t, f'E{r}', None, inp=True, size=11, fmt=MONEY); put(t, f'F{r}', f'=D{r}-E{r}', size=11, fmt=MONEY)
put(t, 'B11', 'Total', True, 11)
for c in 'DEF': put(t, f'{c}11', f'=SUM({c}6:{c}10)', True, 11, fmt=MONEY)
put(t, 'B13', 'Dates are for US federal estimated tax. January 15, 2028 is a Saturday and Monday the 17th is a holiday, so that payment moves to January 18. Check irs.gov (Form 1040-ES) before you pay; your state may have its own dates. The set-aside is your own savings target, not a calculation of what you owe.', size=10, wrap=True)
t.merge_cells('B13:F13'); t.row_dimensions[13].height = 62

for n in ('Start here','Today','Bills','Year','Tax dates','Setup'): wb[n].page_setup.fitToHeight = 1
wb._sheets = [wb[n] for n in ('Start here','Today','Pay log','Spending','Bills','Year','Tax dates','Setup')]
wb.active = 0
wb.save(OUT)
