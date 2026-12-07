// Simplified Chinese. Terms: 弃船 abandonment, 船员 crew, 遣返 repatriation, 工资储备 wage reserve, 签约上船 sign-on, 船员报告 crew report, 船东 shipowner.
export const zh: Record<string, string> = {
  // navigation
  'How it works': '工作原理', 'Voyage': '航程', 'The chip': '芯片', 'Proof': '验证', 'Cases': '案例', 'Docs': '文档', 'Fleet': '船队',
  'Guided tour': '导览', 'Connect wallet': '连接钱包', 'Connecting…': '连接中…', 'Skip to content': '跳到正文',
  // landing
  'Four months of wages, on board before he signs on.': '四个月的工资，在他签约上船之前就已存入。',
  "A shipowner locks four months of each berth's wages and the fare home before anyone signs on. The Flare chip on X Layer releases them the day the ship is abandoned: it lights a latch nobody can unlight, and the reserve moves to the crew.": '船东在任何人签约上船之前，就为每个铺位锁定四个月的工资和回家的旅费。船舶被弃的当天，X Layer 上的 Flare 芯片就会放出这笔储备：它点亮一个无人能再熄灭的锁闩，储备随即转入船员账户。',
  'Watch a voyage': '观看一次航程', 'Read the chip': '查看芯片',
  'Day 63 at anchor': '锚地第 63 天', 'The ship is still there. The pay is not.': '船还在，工资没了。',
  'A wiper signs on for a contract that says wages arrive monthly. In the second month they stop. The ship sits at anchor, the owner stops answering, and the crew buys food from what is left.': '一名机舱擦拭工签下合同，上面写着工资按月发放。到了第二个月，工资停了。船停在锚地，船东不再回应，船员只能用剩下的钱买吃的。',
  'The Maritime Labour Convention already says what happens next: after two months without pay the crew count as abandoned, and a financial security must cover up to four months of wages and the trip home.': '《海事劳工公约》早已写明接下来怎么办：连续两个月不发工资，船员即被视为遭弃船；财务担保必须覆盖最多四个月的工资和回家的旅程。',
  'The rule exists. The wait is the problem. One insurer in an ITF paper took eight months to accept liability. Kedgeline moves the money before that argument starts: the reserve is locked first, and a chip decides.': '规则是有的，问题在于等待。国际运输工人联合会（ITF）一份文件里，有一家保险公司用了八个月才认账。Kedgeline 在争论开始之前就让钱到位：先锁定储备，再由芯片裁决。',
  'Three rules': '三条规则', 'Rule 1': '规则一', 'Rule 2': '规则二', 'Rule 3': '规则三',
  'No reserve, no sign-on': '没有储备，不能签约上船', 'Wages arrive daily': '工资每日到账', 'The latch lights once': '锁闩只点亮一次',
  'The Gangway chip checks six conditions before a sailor can sign on. If the four months and the fare are not locked, it refuses with a code you can read.': '舷梯芯片在水手签约上船前检查六项条件。四个月的工资和旅费若没有锁定，它就会拒绝，并给出一个可以读懂的代码。',
  'Each ship day the chest pays a berth its day wage from the running fund, straight to an account the sailor owns. A missed day is recorded, not hidden.': '每个船日，资金箱从运营资金里把当天的工资直接付到水手自己的账户。漏发的一天会被记录，不会被隐藏。',
  'The Flare chip counts unpaid days. At the threshold it lights a latch and the whole reserve is released. Paying late afterwards changes nothing.': 'Flare 芯片统计欠薪天数。到达门槛时它点亮锁闩，整笔储备随即放出。事后再补发，也改变不了结果。',
  'Who it is for and who pays': '服务对象与付费方', 'Seafarer': '船员', 'Shipowner or manning agent': '船东或船员代理',
  'Flag registry or union': '船旗国登记机构或工会',
  'Signs on only when the reserve is locked. Owns the crew account the wages land in. Can send a crew report, ask for repatriation and print a statement.': '只有储备锁定后才签约上船。拥有接收工资的船员账户。可以提交船员报告、申请遣返并打印对账单。',
  'Locks four months of wages and the fare per berth once, funds the running days, and gets surplus back only while no one is abandoned.': '为每个铺位一次性锁定四个月的工资和旅费，为日常运营注资，只有在无人被弃时才能取回盈余。',
  'Reads the same public record. One address shows every vessel, every day paid and every release, with no private ledger.': '读取同一份公开记录。一个地址就能看到每艘船、每个已付工资的日子和每一次放款，没有任何私有账本。',
  // voyage
  'Watch the latch light': '看锁闩点亮', 'Recorded voyage': '已记录的航程', 'Your voyage': '你的航程',
  'First a finished voyage, with every step tied to a transaction you can open. Then your own: sign on to a vessel with your wallet and watch the same chip decide.': '先看一次已完成的航程，每一步都对应一笔可以打开查看的交易。再看你自己的：用钱包签约上船，看同一枚芯片做出裁决。',
  'Switch to X Layer': '切换到 X Layer', 'Unpaid days': '欠薪天数', 'Aboard': '在船', 'Reserve': '工资储备', 'Running fund': '运营资金',
  'What do reserve, running fund and earnings mean?': '储备、运营资金和收入分别是什么意思？',
  'How to send your signature': '如何发送你的签名', 'Sign only. We send it, free.': '只需签名，由我们免费代发。', 'Send it yourself (needs a little OKB)': '自己发送（需要少量 OKB）',
  'The signature is your agreement. The relay can only send exactly what you signed; the chest checks it and refuses anything else.': '签名就是你的同意。中继只能原样发送你签署的内容；资金箱会核对签名，并拒绝其他一切。',
  // berth
  'What is my money?': '我的钱有多少？', 'What am I owed?': '我被欠了多少？', 'What happens next?': '接下来会怎样？',
  'Secured on board': '已存入船上', 'In your crew account': '在你的船员账户', 'Ready to send home': '可汇回家',
  'Unpaid': '欠薪', 'Daily pay': '日薪', 'Last paid': '最近发放', 'none yet': '暂无',
  'Sign on from the voyage page.': '请在航程页面签约上船。', 'Crew account': '船员账户', 'Crew': '船员', 'In account': '账户余额',
  'Allotment home': '汇款回家', 'Request repatriation': '申请遣返', 'Send crew report': '提交船员报告', 'Statement': '对账单', 'Family view': '家属视图',
  'Share a family link': '分享家属链接', 'Copy link': '复制链接', 'Balance held': '保管的余额', 'Wage payments': '工资发放记录', 'Allotments sent': '已汇款项',
  'Reserve on board': '船上的工资储备', 'Days aboard': '在船天数', 'Latch': '锁闩', 'Dark': '未亮', 'Lit': '已亮',
  'Months of wages on board': '船上的工资月数', 'Released': '已放款',
  // family
  'The guarantee has been released to the crew': '保障金已放给船员', 'Four months of wages are on board': '四个月的工资已存入船上',
  'No wallet is needed to read this page. It shows what the chest holds for one berth.': '查看此页无需钱包。它显示资金箱为一个铺位保管的款项。',
  'Held for this crew member': '为该船员保管', 'Last wage received': '最近一次收到工资', 'Missed days now': '当前欠薪天数', 'Status': '状态',
  'Abandonment rule met': '已达到弃船条件', 'Reserve locked': '储备已锁定', 'Guaranteed': '有保障', 'Flare lit': 'Flare 已点亮',
  "Open the sailor's berth page": '打开水手的铺位页面', 'Open the statement of wages and allotments': '打开工资与汇款对账单',
  // chip
  'Flare, gate by gate': 'Flare 芯片，逐个逻辑门', 'Chip lab': '芯片实验台', 'Exhaustive proof': '穷尽验证', 'Netlists and size': '网表与规模',
  // proof
  'Check it yourself': '自己验证', 'FACTS': '事实数据', 'Transactions': '交易', 'Refusals the chest and chip gave': '资金箱与芯片给出的拒绝', 'Addresses': '地址',
  'Every cell below is a gate of the Flare chip taped out on X Layer. Move the controls and the cells change. Then ask X Layer to run the same beat and compare.': '下面每一个格子都是在 X Layer 上流片的 Flare 芯片中的一个逻辑门。拨动控件，格子随之变化。然后让 X Layer 运行同一拍，对照结果。',
  'Open the full chip page': '打开完整的芯片页面', 'Numbers a script wrote': '由脚本生成的数据', 'Run a voyage': '跑一次航程', 'Open the voyage': '打开航程',
  'Replay the recorded voyage, or sign on with your own wallet and watch the latch light.': '回放已记录的航程，或用你自己的钱包签约上船，看锁闩点亮。',
  'Demo scale keeps the test funds small. The chip and the rules do not change with the amounts.': '演示规模让测试资金保持很小。芯片和规则不会随金额改变。',
  'Shipowner': '船东', 'Seafarer ': '船员', 'Who': '谁', 'Pays': '支付', 'For': '用于', 'Fact': '事实', 'Value': '数值', 'Source': '来源',
  'Step': '步骤', 'Day': '日', 'Transaction': '交易', 'Reserve locked ': '储备已锁定', 'Sign-on': '签约上船', 'Day paid': '已付工资日', 'Day missed': '漏发日', 'Warning': '预警', 'Flare lit ': 'Flare 已点亮', 'Reserve released': '储备已放出',
  'Unpaid days so far': '迄今欠薪天数', 'Threshold': '门槛', 'Wage paid today': '今日已发工资', 'Crew aboard': '船员在船', 'Crew report quorum': '船员报告达到法定人数', 'Repatriation overdue': '遣返逾期', 'Ask X Layer': '询问 X Layer',
  // misc
  'Language': '语言', 'English': '英文',
};
