import fs from 'fs';

const pagePath = 'd:\\Project\\sieu-noi-tro\\src\\app\\page.tsx';
let content = fs.readFileSync(pagePath, 'utf8');

// The fuzzy matcher deleted from `charity: number;` down to `const [selectedPromo, setSelectedPromo] = useState<any>(null);`
// I need to put it back exactly.

const toRestore = `  charity: number;
  jobs: number;
};

export default function BookingWizard() {
  const [step, setStep] = useState(1);
  const [category, setCategory] = useState('');
  const [selectedSubServices, setSelectedSubServices] = useState<string[]>([]);
  const [selectedPackage, setSelectedPackage] = useState(PACKAGES[0]);
  const [scheduledTime, setScheduledTime] = useState('');
  const [locationAddress, setLocationAddress] = useState('');
  const [selectedHelper, setSelectedHelper] = useState<any>(null);
  
  const [activeTab, setActiveTab] = useState('HOME');
  const [selectedPromo, setSelectedPromo] = useState<any>(null);`;

// Find where to insert it. The diff showed it replaced the space between `points: number;` and `const [showQrModal, setShowQrModal] = useState(false);`
content = content.replace(
  `  points: number;\r\n  const [showQrModal, setShowQrModal] = useState(false);`, 
  `  points: number;\r\n${toRestore}\r\n  const [showQrModal, setShowQrModal] = useState(false);`
);

content = content.replace(
  `  points: number;\n  const [showQrModal, setShowQrModal] = useState(false);`, 
  `  points: number;\n${toRestore}\n  const [showQrModal, setShowQrModal] = useState(false);`
);

fs.writeFileSync(pagePath, content, 'utf8');
console.log('Restored');
