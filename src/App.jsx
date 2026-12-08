import React, { Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import MainLayout from './layouts/MainLayout';
import ServiceLayout from './layouts/ServiceLayout';
import Home from './pages/Home';
import TextToSpeech from './pages/TextToSpeech';
import WhatsAppGenerator from './pages/WhatsAppGenerator';
import PdfMerger from './pages/PdfMerger';
import PdfToImages from './pages/PdfToImages';
import QrGenerator from './pages/QrGenerator';
import ImageCompressor from './pages/ImageCompressor';
import ImageConverter from './pages/ImageConverter';
import ImageToPdf from './pages/ImageToPdf';
import ColorPicker from './pages/ColorPicker';
import WatermarkAdder from './pages/WatermarkAdder';
import RemoveBackground from './pages/RemoveBackground';
import InvoiceGenerator from './pages/InvoiceGenerator';
import FrameSnap from './pages/FrameSnap';
import DatabaseConverter from './pages/DatabaseConverter';
import DnsTracker from './pages/DnsTracker';
import Base64Converter from './pages/Base64Converter';
import UrlEncoder from './pages/UrlEncoder';
import HashGenerator from './pages/HashGenerator';
import CsvJsonConverter from './pages/CsvJsonConverter';
import AiPurger from './pages/AiPurger';
import AiChat from './pages/AiChat';
import MarkdownToPdf from './pages/MarkdownToPdf';
import DocumentToPdf from './pages/DocumentToPdf';
import ImageToSvg from './pages/ImageToSvg';
import OpenRouterModels from './pages/OpenRouterModels';
import GitHubExplorer from './pages/GitHubExplorer';
import IpLookup from './pages/IpLookup';
import WeatherForecast from './pages/WeatherForecast';
import CdnLookup from './pages/CdnLookup';
import BadgeGenerator from './pages/BadgeGenerator';
import QuickChartStudio from './pages/QuickChartStudio';
import SslLookup from './pages/SslLookup';
import HttpTester from './pages/HttpTester';
import PackageInspector from './pages/PackageInspector';
import CurrencyCrypto from './pages/CurrencyCrypto';
import AvatarGenerator from './pages/AvatarGenerator';
import DiagramRenderer from './pages/DiagramRenderer';
import SqliteStudio from './pages/SqliteStudio';
import OcrExtractor from './pages/OcrExtractor';
import BarcodeScanner from './pages/BarcodeScanner';
import CronParser from './pages/CronParser';
import FakeDataGenerator from './pages/FakeDataGenerator';
import ColorContrast from './pages/ColorContrast';
import ExifReader from './pages/ExifReader';
import PincodeLookup from './pages/PincodeLookup';
import { services } from './utils/serviceData';

// Placeholder component for unimplemented services
const PlaceholderService = ({ title }) => (
  <div className="text-center py-12">
    <h2 className="text-2xl font-bold mb-4">{title}</h2>
    <p>This service is being ported to React. Coming soon!</p>
  </div>
);

function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<div className="flex justify-center p-8">Loading...</div>}>
        <Routes>
          <Route path="/" element={<MainLayout />}>
            <Route index element={<Home />} />
          </Route>

          <Route path="/invoice-generator" element={<InvoiceGenerator />} />

          <Route element={<ServiceLayout />}>
            <Route path="/text-to-speech" element={<TextToSpeech />} />
            <Route path="/whatsapp-generator" element={<WhatsAppGenerator />} />
            <Route path="/pdf-merger" element={<PdfMerger />} />
            <Route path="/pdf-to-images" element={<PdfToImages />} />
            <Route path="/qr-generator" element={<QrGenerator />} />
            <Route path="/image-compressor" element={<ImageCompressor />} />
            <Route path="/image-converter" element={<ImageConverter />} />
            <Route path="/image-to-pdf" element={<ImageToPdf />} />
            <Route path="/color-picker" element={<ColorPicker />} />
            <Route path="/watermark-adder" element={<WatermarkAdder />} />
            <Route path="/remove-background" element={<RemoveBackground />} />
            <Route path="/framesnap" element={<FrameSnap />} />
            <Route path="/database-converter" element={<DatabaseConverter />} />
            <Route path="/dns-tracker" element={<DnsTracker />} />
            <Route path="/base64-converter" element={<Base64Converter />} />
            <Route path="/url-encoder" element={<UrlEncoder />} />
            <Route path="/hash-generator" element={<HashGenerator />} />
            <Route path="/csv-json-converter" element={<CsvJsonConverter />} />
            <Route path="/ai-purger" element={<AiPurger />} />
            <Route path="/ai-chat" element={<AiChat />} />
            <Route path="/markdown-to-pdf" element={<MarkdownToPdf />} />
            <Route path="/document-to-pdf" element={<DocumentToPdf />} />
            <Route path="/image-to-svg" element={<ImageToSvg />} />
            <Route path="/openrouter-models" element={<OpenRouterModels />} />
            <Route path="/github-explorer" element={<GitHubExplorer />} />
            <Route path="/ip-lookup" element={<IpLookup />} />
            <Route path="/weather-forecast" element={<WeatherForecast />} />
            <Route path="/cdn-lookup" element={<CdnLookup />} />
            <Route path="/badge-generator" element={<BadgeGenerator />} />
            <Route path="/quickchart-studio" element={<QuickChartStudio />} />
            <Route path="/ssl-lookup" element={<SslLookup />} />
            <Route path="/http-tester" element={<HttpTester />} />
            <Route path="/package-inspector" element={<PackageInspector />} />
            <Route path="/currency-crypto" element={<CurrencyCrypto />} />
            <Route path="/avatar-generator" element={<AvatarGenerator />} />
            <Route path="/diagram-renderer" element={<DiagramRenderer />} />
            <Route path="/sqlite-studio" element={<SqliteStudio />} />
            <Route path="/ocr-extractor" element={<OcrExtractor />} />
            <Route path="/barcode-scanner" element={<BarcodeScanner />} />
            <Route path="/cron-parser" element={<CronParser />} />
            <Route path="/fake-data" element={<FakeDataGenerator />} />
            <Route path="/color-contrast" element={<ColorContrast />} />
            <Route path="/exif-reader" element={<ExifReader />} />
            <Route path="/pincode-lookup" element={<PincodeLookup />} />

            {services.filter(s =>
              s.id !== 'text-to-speech' &&
              s.id !== 'whatsapp-generator' &&
              s.id !== 'pdf-merger' &&
              s.id !== 'pdf-to-images' &&
              s.id !== 'qr-generator' &&
              s.id !== 'image-compressor' &&
              s.id !== 'image-converter' &&
              s.id !== 'image-to-pdf' &&
              s.id !== 'color-picker' &&
              s.id !== 'watermark-adder' &&
              s.id !== 'remove-background' &&
              s.id !== 'invoice-generator' &&
              s.id !== 'framesnap' &&
              s.id !== 'database-converter' &&
              s.id !== 'dns-tracker' &&
              s.id !== 'base64-converter' &&
              s.id !== 'url-encoder' &&
              s.id !== 'hash-generator' &&
              s.id !== 'csv-json-converter' &&
              s.id !== 'ai-purger' &&
              s.id !== 'markdown-to-pdf' &&
              s.id !== 'document-to-pdf' &&
              s.id !== 'image-to-svg' &&
              s.id !== 'openrouter-models' &&
              s.id !== 'github-explorer' &&
              s.id !== 'ip-lookup' &&
              s.id !== 'weather-forecast' &&
              s.id !== 'cdn-lookup' &&
              s.id !== 'badge-generator' &&
              s.id !== 'quickchart-studio' &&
              s.id !== 'ssl-lookup' &&
              s.id !== 'http-tester' &&
              s.id !== 'package-inspector' &&
              s.id !== 'currency-crypto' &&
              s.id !== 'avatar-generator' &&
              s.id !== 'diagram-renderer' &&
              s.id !== 'sqlite-studio' &&
              s.id !== 'ocr-extractor' &&
              s.id !== 'barcode-scanner' &&
              s.id !== 'cron-parser' &&
              s.id !== 'fake-data' &&
              s.id !== 'color-contrast' &&
              s.id !== 'exif-reader' &&
              s.id !== 'pincode-lookup'
            ).map(service => (
              <Route
                key={service.id}
                path={`/${service.id}`}
                element={<PlaceholderService title={service.title} />}
              />
            ))}
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default App;
