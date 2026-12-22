
from abc import ABC, abstractmethod


class ExtractUseCase(ABC):
    
    @abstractmethod
    def extract_train_data(self):
        ...
        
    @abstractmethod
    def extract_test_data(self): 
        ...     
        
    @abstractmethod
    def get_stats(self):
        ...
    
    @abstractmethod    
    def detect_data_type(self, values):
        ...
        
    @abstractmethod
    def find_outliers(self, values):
        ...
        
    @abstractmethod
    def get_features(self):
        ...
        
    @abstractmethod
    def get_train_page(self, column, keyword, page, page_size):
        ...
        
    @abstractmethod
    def to_passenger(self, row):
        ...
        
    @abstractmethod
    def extract_title(self, name):
        ...
        
    @abstractmethod
    def apply_preprocess(self, selections):
        ...