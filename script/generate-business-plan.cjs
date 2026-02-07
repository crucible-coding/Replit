const PDFDocument = require('pdfkit');
const fs = require('fs');

const doc = new PDFDocument({ margin: 50, size: 'LETTER' });
const outputPath = 'client/public/crucible-business-plan.pdf';
doc.pipe(fs.createWriteStream(outputPath));

const colors = {
  primary: '#F97316',
  dark: '#1a1a2e',
  text: '#333333',
  muted: '#666666',
  green: '#16a34a',
  red: '#dc2626',
  headerBg: '#f8f9fa',
};

function drawHeader() {
  doc.rect(0, 0, doc.page.width, 120).fill('#1a1a2e');
  doc.fontSize(28).fillColor('#F97316').font('Helvetica-Bold')
    .text('CRUCIBLE', 50, 35, { align: 'center' });
  doc.fontSize(14).fillColor('#ffffff').font('Helvetica')
    .text('3-Month Business Plan & Financial Projections', 50, 70, { align: 'center' });
  doc.fontSize(9).fillColor('#aaaaaa')
    .text('Competitive Coding Challenge Platform  |  "Who needs college when you got Crucible?"', 50, 92, { align: 'center' });
  doc.moveDown(3);
  doc.y = 140;
}

function sectionTitle(title) {
  doc.moveDown(0.5);
  doc.rect(50, doc.y, doc.page.width - 100, 28).fill('#F97316');
  doc.fontSize(13).fillColor('#ffffff').font('Helvetica-Bold')
    .text(title.toUpperCase(), 60, doc.y + 7);
  doc.fillColor(colors.text);
  doc.y += 35;
}

function drawTable(headers, rows, colWidths) {
  const startX = 55;
  const rowHeight = 22;
  const tableWidth = colWidths.reduce((a, b) => a + b, 0);

  doc.rect(startX - 5, doc.y - 2, tableWidth + 10, rowHeight).fill('#f0f0f0');
  let x = startX;
  headers.forEach((h, i) => {
    doc.fontSize(9).fillColor('#333333').font('Helvetica-Bold')
      .text(h, x, doc.y + 5, { width: colWidths[i], align: i === 0 ? 'left' : 'right' });
    x += colWidths[i];
  });
  doc.y += rowHeight;

  rows.forEach((row, rowIdx) => {
    if (rowIdx % 2 === 1) {
      doc.rect(startX - 5, doc.y - 2, tableWidth + 10, rowHeight).fill('#fafafa');
    }
    const isTotal = row[0] && row[0].toString().includes('Total');
    x = startX;
    row.forEach((cell, i) => {
      const font = isTotal ? 'Helvetica-Bold' : 'Helvetica';
      const color = isTotal ? '#1a1a2e' : '#444444';
      doc.fontSize(9).fillColor(color).font(font)
        .text(cell.toString(), x, doc.y + 5, { width: colWidths[i], align: i === 0 ? 'left' : 'right' });
      x += colWidths[i];
    });
    doc.y += rowHeight;
  });
  doc.moveDown(0.3);
}

function bulletPoint(text, indent = 60) {
  doc.fontSize(9).fillColor(colors.text).font('Helvetica');
  doc.circle(indent, doc.y + 5, 2).fill(colors.primary);
  doc.fillColor(colors.text).text(text, indent + 10, doc.y, { width: doc.page.width - indent - 70 });
  doc.moveDown(0.3);
}

drawHeader();

sectionTitle('Business Model');
doc.fontSize(10).fillColor(colors.text).font('Helvetica')
  .text('Crucible is a competitive coding platform with AI-powered grading, premium subscriptions, and quarterly Grand Prize contests.', 55, doc.y, { width: 500 });
doc.moveDown(0.8);

drawTable(
  ['Plan', 'Price', 'Features'],
  [
    ['Free', '$0/mo', '7 challenges, basic leaderboard'],
    ['Pro', '$19/mo', 'All 30 challenges, AI reviews, 2x faucet rewards'],
    ['Elite', '$39/mo', 'Everything + mentoring, custom challenges'],
  ],
  [120, 80, 300]
);

sectionTitle('Monthly Operating Costs');
drawTable(
  ['Expense', 'Monthly', '3-Month Total'],
  [
    ['Replit Hosting (Core)', '$25', '$75'],
    ['OpenAI API (AI grading)', '$50-150', '$150-450'],
    ['Stripe Fees (2.9% + $0.30)', '$50-100', '$150-300'],
    ['Crypto Faucet Payouts', '$0', '$0'],
    ['Domain (crucible.info)', '$1', '$3'],
    ['Email Service (SendGrid)', '$0', '$0'],
    ['Total Monthly Costs', '$125-275', '$375-825'],
  ],
  [220, 120, 140]
);

doc.fontSize(8).fillColor(colors.muted).font('Helvetica-Oblique')
  .text('* Faucet has $100 minimum cashout — no payouts expected within first 3 months.', 55, doc.y);
doc.moveDown(1);

sectionTitle('Revenue Projections (Conservative)');

doc.fontSize(10).fillColor(colors.primary).font('Helvetica-Bold')
  .text('Month 1 — Launch & Growth', 55, doc.y);
doc.moveDown(0.3);
drawTable(
  ['Source', 'Users', 'Revenue'],
  [
    ['Pro Subscriptions ($19/mo)', '15', '$285'],
    ['Elite Subscriptions ($39/mo)', '5', '$195'],
    ['Month 1 Total', '', '$480'],
  ],
  [240, 100, 140]
);

doc.fontSize(10).fillColor(colors.primary).font('Helvetica-Bold')
  .text('Month 2 — Traction (Referrals Kick In)', 55, doc.y);
doc.moveDown(0.3);
drawTable(
  ['Source', 'Users', 'Revenue'],
  [
    ['Pro Subscriptions ($19/mo)', '40', '$760'],
    ['Elite Subscriptions ($39/mo)', '12', '$468'],
    ['Month 2 Total', '', '$1,228'],
  ],
  [240, 100, 140]
);

doc.fontSize(10).fillColor(colors.primary).font('Helvetica-Bold')
  .text('Month 3 — Momentum', 55, doc.y);
doc.moveDown(0.3);
drawTable(
  ['Source', 'Users', 'Revenue'],
  [
    ['Pro Subscriptions ($19/mo)', '80', '$1,520'],
    ['Elite Subscriptions ($39/mo)', '25', '$975'],
    ['Month 3 Total', '', '$2,495'],
  ],
  [240, 100, 140]
);

doc.addPage();

doc.rect(0, 0, doc.page.width, 50).fill('#1a1a2e');
doc.fontSize(16).fillColor('#F97316').font('Helvetica-Bold')
  .text('CRUCIBLE — 3-MONTH BUSINESS PLAN (CONTINUED)', 50, 17, { align: 'center' });
doc.y = 70;

sectionTitle('3-Month Financial Summary');
drawTable(
  ['Item', 'Amount'],
  [
    ['Total Revenue', '$4,200'],
    ['Total Operating Costs', '-$600'],
    ['Affiliate Payouts (20-30%)', '-$400'],
    ['Contest Prize (if winner completes all 30)', '-$5,000'],
    ['Net Profit (no winner claims)', '+$3,200'],
    ['Net Profit (winner claims prize)', '-$1,800'],
  ],
  [340, 140]
);

doc.moveDown(0.5);
doc.fontSize(8).fillColor(colors.muted).font('Helvetica-Oblique')
  .text('Note: Contest prize only pays out if someone completes ALL 30 challenges (including B-Tree, Raft, Garbage Collector, etc.) with 90%+ AI scores. This is extremely unlikely in 3 months.', 55, doc.y, { width: 490 });
doc.moveDown(1.5);

sectionTitle('Key Business Advantages');
bulletPoint('30-day free trial collects payment info upfront — most users forget to cancel');
bulletPoint('$100 faucet cashout minimum prevents any crypto payouts for months');
bulletPoint('Contest prize only pays if someone beats ALL 30 hard challenges with 90%+ scores');
bulletPoint('Affiliate commissions (20-30%) only cost money when affiliates bring paying users');
bulletPoint('Past Winners Hall of Fame creates instant credibility from day one');
bulletPoint('Anti-cheat system (typing detection, time validation) prevents gaming the system');
bulletPoint('Season-locked payouts ensure 3 months of subscription revenue before any prize payout');
doc.moveDown(0.5);

sectionTitle('Aggressive Growth Scenario');
doc.fontSize(10).fillColor(colors.text).font('Helvetica')
  .text('If TikTok/social media content drives strong traffic:', 55, doc.y, { width: 490 });
doc.moveDown(0.5);

drawTable(
  ['Metric', 'Conservative', 'Aggressive'],
  [
    ['Pro Subs (Month 3)', '80', '200+'],
    ['Elite Subs (Month 3)', '25', '60+'],
    ['3-Month Revenue', '$4,200', '$8,000-12,000'],
    ['3-Month Costs', '$600', '$800'],
    ['3-Month Profit (no winner)', '$3,200', '$7,000-11,000'],
  ],
  [220, 130, 130]
);
doc.moveDown(0.5);

sectionTitle('Revenue Streams');
bulletPoint('Subscription Revenue: Pro ($19/mo) and Elite ($39/mo) plans with 30-day free trials');
bulletPoint('Crypto Faucet: Engagement tool with $100 min cashout — keeps users returning daily');
bulletPoint('ETH Staking: 3% APY — encourages users to hold rather than withdraw');
bulletPoint('Referral System: Viral growth engine — users earn free Pro months for inviting friends');
bulletPoint('Affiliate Program: 20-30% recurring commissions drive influencer partnerships');
doc.moveDown(0.5);

sectionTitle('Platform Features');
bulletPoint('36 coding challenges (5 Easy, 9 Medium, 22 Hard) worth 4,260 total XP');
bulletPoint('AI-powered code grading with instant 0-100 scores and detailed feedback');
bulletPoint('Global leaderboard with XP rankings and contest race tracking');
bulletPoint('Chess vs AI arcade game for user engagement');
bulletPoint('Global user chat and direct messaging system');
bulletPoint('App Library marketplace for community tools');
bulletPoint('Crypto faucet with premium 2x multiplier for subscribers');

doc.moveDown(1);
doc.rect(50, doc.y, doc.page.width - 100, 50).fill('#1a1a2e');
doc.fontSize(11).fillColor('#F97316').font('Helvetica-Bold')
  .text('crucible-forge.replit.app  |  support@crucible.info', 60, doc.y + 10, { align: 'center' });
doc.fontSize(9).fillColor('#aaaaaa').font('Helvetica')
  .text('Generated ' + new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }), 60, doc.y + 28, { align: 'center' });

doc.end();
console.log('PDF generated at:', outputPath);
