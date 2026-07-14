from setuptools import setup, find_packages

setup(
    name='rns-meshstick',
    version='0.1.0',
    description='MeshStick interface for Reticulum',
    packages=find_packages(where='src'),
    package_dir={'': 'src'},
    install_requires=[
        'pyusb>=1.2.1',
        'rns>=0.5.9'
    ],
    classifiers=[
        'Programming Language :: Python :: 3',
        'License :: OSI Approved :: MIT License',
        'Operating System :: OS Independent',
    ],
    python_requires='>=3.7',
)
