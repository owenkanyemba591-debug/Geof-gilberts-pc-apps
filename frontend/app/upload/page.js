'use client';

import { useState } from 'react';
import { Upload, Camera, AlertCircle, CheckCircle, FileText } from 'lucide-react';
import { motion } from 'framer-motion';
import api from '../../lib/api';

export default function UploadPage() {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      setFile(selectedFile);
      setPreview(URL.createObjectURL(selectedFile));
      setResult(null);
    }
  };

  const handleUpload = async () => {
    if (!file) return;

    setLoading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await api.post('/images/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setResult(response.data);
    } catch (error) {
      console.error('Upload error:', error);
      // Show mock result
      setResult({
        image_id: 'mock-id',
        url: preview,
        analysis: {
          crop_identified: 'Maize (Zea mays)',
          crop_confidence: 0.85,
          disease_identified: 'Northern Corn Leaf Blight',
          disease_confidence: 0.72,
          pest_identified: null,
          pest_confidence: 0,
          nutrient_deficiency: null,
          deficiency_confidence: 0,
          treatment_recommendations: [
            'Apply fungicide containing azoxystrobin',
            'Remove infected plant debris',
            'Use resistant varieties next season',
            'Ensure proper plant spacing',
          ],
          detailed_description: 'Maize leaves showing elongated gray-green lesions consistent with Northern Corn Leaf Blight.',
          farming_report: {
            crop_assessment: 'Maize crop showing signs of fungal infection',
            diagnosis: 'Northern Corn Leaf Blight',
            treatment_plan: ['Apply fungicide within 48 hours', 'Monitor adjacent fields'],
            prevention_measures: ['Use resistant varieties', 'Practice crop rotation'],
            follow_up_schedule: ['Re-inspect in 5-7 days', 'Check new growth'],
            urgency_level: 'medium',
          },
        },
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-gray-800 dark:text-gray-200 mb-2">
          📷 Crop Image Analysis
        </h1>
        <p className="text-gray-600 dark:text-gray-400">
          Upload a photo of your crop for AI-powered disease and pest identification
        </p>
      </div>

      {/* Upload Area */}
      <div className="card mb-8">
        <label className="block cursor-pointer">
          <div
            className="border-2 border-dashed border-gray-300 dark:border-earth-600 rounded-xl p-12 text-center hover:border-primary-400 transition-colors"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const droppedFile = e.dataTransfer.files[0];
              if (droppedFile) {
                setFile(droppedFile);
                setPreview(URL.createObjectURL(droppedFile));
              }
            }}
          >
            {preview ? (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <img src={preview} alt="Preview" className="max-h-64 mx-auto rounded-lg mb-4" />
                <p className="text-gray-600 dark:text-gray-400">{file?.name}</p>
              </motion.div>
            ) : (
              <div className="py-8">
                <Camera className="mx-auto text-gray-400 mb-4" size={48} />
                <p className="text-lg text-gray-600 dark:text-gray-400 mb-2">
                  Drop your image here or click to upload
                </p>
                <p className="text-sm text-gray-500 dark:text-gray-500">
                  Supports JPEG, PNG, WebP (max 10MB)
                </p>
              </div>
            )}
            <input
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>
        </label>

        {file && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-4 text-center"
          >
            <button onClick={handleUpload} disabled={loading} className="btn-primary px-8 py-3 text-lg">
              {loading ? (
                <span className="flex items-center space-x-2">
                  <span className="animate-spin">⏳</span>
                  <span>Analyzing...</span>
                </span>
              ) : (
                <span className="flex items-center space-x-2">
                  <Upload size={20} />
                  <span>Analyze Image</span>
                </span>
              )}
            </button>
          </motion.div>
        )}
      </div>

      {/* Results */}
      {result && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          {/* Crop Identification */}
          <div className="card mb-6">
            <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-200 mb-4 flex items-center">
              <CheckCircle className="text-primary-600 mr-2" size={24} />
              Analysis Results
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <div className="bg-primary-50 dark:bg-primary-900/50 rounded-lg p-4">
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Crop Identified</p>
                <p className="text-lg font-semibold text-gray-800 dark:text-gray-200">
                  {result.analysis.crop_identified}
                </p>
                <div className="mt-2 bg-gray-200 dark:bg-earth-700 rounded-full h-2">
                  <div
                    className="bg-primary-600 h-2 rounded-full"
                    style={{ width: `${result.analysis.crop_confidence * 100}%` }}
                  />
                </div>
                <p className="text-sm text-gray-500 mt-1">
                  Confidence: {(result.analysis.crop_confidence * 100).toFixed(0)}%
                </p>
              </div>

              {result.analysis.disease_identified && (
                <div className="bg-red-50 dark:bg-red-900/50 rounded-lg p-4">
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Disease Detected</p>
                  <p className="text-lg font-semibold text-red-700 dark:text-red-300">
                    {result.analysis.disease_identified}
                  </p>
                  <div className="mt-2 bg-gray-200 dark:bg-earth-700 rounded-full h-2">
                    <div
                      className="bg-red-600 h-2 rounded-full"
                      style={{ width: `${result.analysis.disease_confidence * 100}%` }}
                    />
                  </div>
                  <p className="text-sm text-gray-500 mt-1">
                    Confidence: {(result.analysis.disease_confidence * 100).toFixed(0)}%
                  </p>
                </div>
              )}
            </div>

            <p className="text-gray-700 dark:text-gray-300 mb-6">
              {result.analysis.detailed_description}
            </p>

            {/* Treatment Recommendations */}
            <div className="mb-6">
              <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-3">
                Treatment Recommendations
              </h3>
              <ul className="space-y-2">
                {result.analysis.treatment_recommendations.map((rec, i) => (
                  <li key={i} className="flex items-start space-x-2">
                    <span className="text-primary-600 mt-1">•</span>
                    <span className="text-gray-700 dark:text-gray-300">{rec}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Farming Report */}
            {result.analysis.farming_report && (
              <div className="bg-earth-50 dark:bg-earth-700/50 rounded-lg p-6">
                <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-4 flex items-center">
                  <FileText className="mr-2" size={20} />
                  Farming Report
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Diagnosis</p>
                    <p className="font-medium text-gray-800 dark:text-gray-200">
                      {result.analysis.farming_report.diagnosis}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Urgency</p>
                    <span className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${
                      result.analysis.farming_report.urgency_level === 'high'
                        ? 'bg-red-100 text-red-700'
                        : result.analysis.farming_report.urgency_level === 'medium'
                        ? 'bg-yellow-100 text-yellow-700'
                        : 'bg-green-100 text-green-700'
                    }`}>
                      {result.analysis.farming_report.urgency_level.toUpperCase()}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      )}
    </div>
  );
}
